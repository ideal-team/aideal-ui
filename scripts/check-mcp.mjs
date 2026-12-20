import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import assert from 'node:assert/strict';
const client = new Client({ name: 'aideal-check', version: '1.0.0' });
const transport = new StdioClientTransport({
  command: process.execPath,
  args: ['scripts/mcp.mjs'],
});
await client.connect(transport);
try {
  const tools = await client.listTools();
  assert.equal(tools.tools.length, 9);
  const call = async (name, args = {}) => {
    const result = await client.callTool({ name, arguments: args });
    assert.ok(!result.isError, result.content[0].text);
    return result.content[0].text;
  };
  assert.ok(JSON.parse(await call('list_components')).items.some((x) => x.name === 'Button'));
  assert.ok(
    JSON.parse(await call('search_components', { query: '分页' })).some(
      (x) => x.name === 'Pagination',
    ),
  );
  const matches = JSON.parse(await call('search_components', { query: '允许自由输入新邮箱' }));
  assert.equal(matches[0].name, 'AutoComplete');
  const range = JSON.parse(
    await call('search_components', { query: 'DatePicker.RangePicker 怎么用' }),
  );
  assert.equal(range[0].name, 'RangePicker');
  assert.equal(JSON.parse(await call('get_component_api', { name: 'Button' })).props.length, 2);
  assert.match(await call('get_component_examples', { name: 'Button' }), /Checkout/);
  assert.match(await call('get_component_source', { name: 'Button' }), /useSpinner/);
  assert.match(await call('get_pattern', { pattern: 'form' }), /Form\.Item/);
  assert.ok(JSON.parse(await call('get_design_tokens', { mode: 'dark' })).primary);
  const check = JSON.parse(
    await call('validate_component_usage', { name: 'Modal', props: ['visible'] }),
  );
  assert.ok(
    check.variants[0].missing.includes('open') && check.variants[0].unlisted.includes('visible'),
  );
  assert.equal(JSON.parse(await call('get_migration_guide')).react, '19.3.1');
  const examples = JSON.parse(await call('get_component_examples', { name: 'Notification' }));
  assert.match(examples.example, /<Notification /);
  assert.match(examples.article, /^38-/);
  const select = JSON.parse(await call('get_component_examples', { name: 'Select' }));
  assert.ok(select.related.some((file) => file.startsWith('76-')));

  const invalid = await client.callTool({
    name: 'get_component_source',
    arguments: { name: 'MissingComponent' },
  });
  assert.equal(invalid.isError, true);
  console.log('9 MCP tools and an unknown component tested over stdio');
} finally {
  await client.close();
}
