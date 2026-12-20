import React, { useState } from 'react';
import { useTextStream } from 'aideal-ui';
import { Copy } from './Copy';

// Only the local server adds this marker. A static copy never probes an API.
export const modelName = document.querySelector<HTMLMetaElement>(
  'meta[name="aideal-model"]',
)?.content;

type Complete = { code: string; diagnostics: string[] };

export async function requestModel(
  path: string,
  body: Record<string, string>,
  signal: AbortSignal,
) {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    redirect: 'error',
    signal,
  }).catch(() => {
    throw new Error('无法连接本地模型服务，请确认服务正在运行。');
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new Error(payload?.error || '模型暂时不可用，请稍后再试。');
  }
  return response;
}

async function generate(
  component: string,
  task: string,
  signal: AbortSignal,
  append: (delta: string) => void,
): Promise<Complete> {
  const response = await requestModel('/api/generate', { component, task }, signal);
  const reader = response.body?.pipeThrough(new TextDecoderStream()).getReader();
  if (!reader) throw new Error('模型没有返回内容。');
  let pending = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      const lines = (pending + value).split('\n');
      pending = lines.pop() ?? '';
      for (const line of lines) {
        if (!line.trim()) continue;
        const frame = JSON.parse(line);
        if (frame.error) throw new Error(frame.error);
        if (typeof frame.delta === 'string') append(frame.delta);
        if (frame.done && typeof frame.code === 'string' && Array.isArray(frame.diagnostics)) {
          return frame;
        }
      }
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  throw new Error('生成中断，未收到完整的检查结果。');
}

export function ModelPreview({
  component,
  task,
  prompt,
}: {
  component?: string;
  task: string;
  prompt: string;
}) {
  const [output, showOutput] = useState(false);
  const [result, setResult] = useState<Complete>();
  const [failure, setFailure] = useState('');
  const stream = useTextStream(async (input, signal, append) => {
    if (!component) return;
    try {
      const next = await generate(component, input, signal, append);
      if (!signal.aborted) setResult(next);
    } catch (error) {
      if (!signal.aborted)
        setFailure(
          error instanceof Error && error.name === 'Error'
            ? error.message
            : '连接中断，请重新生成。',
        );
      throw error;
    }
  });
  const busy = stream.status === 'running';
  const started = stream.status !== 'idle';
  const text = output ? (result?.code ?? stream.text) : prompt;
  function start() {
    showOutput(true);
    setResult(undefined);
    setFailure('');
    void stream.start(task);
  }
  return (
    <div className="lib-ai-preview">
      <div className="lib-ai-toolbar">
        {started ? (
          <div className="lib-ai-views" role="group" aria-label="查看内容">
            <button aria-pressed={!output} onClick={() => showOutput(false)}>
              提示词
            </button>
            <button aria-pressed={output} onClick={() => showOutput(true)}>
              TSX
            </button>
          </div>
        ) : (
          <h2>给 AI 的提示词</h2>
        )}
        {component && (!output || result) && (
          <Copy text={text} label={output ? '复制代码' : '复制给 AI'} className="lib-ai-copy" />
        )}
      </div>
      {component ? (
        <pre tabIndex={0} role="region" aria-label={output ? '生成的代码' : '提示词预览'}>
          {text || (busy ? '正在等待模型响应…' : '暂无完整代码')}
        </pre>
      ) : (
        <p>选定组件后，这里会显示属性、示例和验收要求。</p>
      )}
      {modelName && component && (
        <>
          {output && !!result?.diagnostics.length && (
            <ul className="lib-ai-diagnostics" aria-label="类型诊断">
              {result.diagnostics.map((message, index) => (
                <li key={index}>{message}</li>
              ))}
            </ul>
          )}
          {failure && (
            <p className="lib-ai-error" role="alert">
              {failure}
            </p>
          )}
          <div className="lib-ai-generate">
            <span role="status">
              {busy
                ? stream.text
                  ? '生成与检查中…'
                  : '连接模型中…'
                : stream.status === 'cancelled'
                  ? '已停止生成'
                  : result
                    ? result.diagnostics.length
                      ? '请检查代码'
                      : '类型检查通过'
                    : 'React 19 · TSX'}
            </span>
            {busy ? (
              <button className="lib-ai-copy" onClick={stream.cancel}>
                停止生成
              </button>
            ) : (
              <button className="lib-ai-copy" onClick={start}>
                {started ? '重新生成' : '生成代码'}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
