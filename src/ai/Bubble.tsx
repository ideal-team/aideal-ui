import { useConfig } from '../theme';
import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { cx } from '../cx';

type RootProps = Omit<
  HTMLAttributes<HTMLElement>,
  'content' | 'children' | 'dangerouslySetInnerHTML'
>;

export interface BubbleProps extends RootProps {
  content: ReactNode;
  avatar?: ReactNode;
  header?: ReactNode;
  footer?: ReactNode;
  placement?: 'start' | 'end';
  variant?: 'filled' | 'outlined' | 'borderless';
  loading?: boolean;
  loadingText?: string;
}

export const Bubble = forwardRef<HTMLElement, BubbleProps>(function Bubble(
  {
    content,
    avatar,
    header,
    footer,
    className,
    placement = 'start',
    variant = 'filled',
    loading = false,
    loadingText,
    ...rest
  },
  ref,
) {
  const { locale } = useConfig();
  return (
    <article
      {...rest}
      ref={ref}
      className={cx('ai-bubble', className)}
      data-placement={placement}
      data-variant={variant}
    >
      {avatar != null && <div className="ai-bubble-avatar">{avatar}</div>}
      <div className="ai-bubble-main">
        {header != null && <header>{header}</header>}
        <div className="ai-bubble-body" aria-busy={loading}>
          {content}
        </div>
        {loading && (
          <span className="ai-bubble-loading" role="status">
            {loadingText ?? (locale === 'en-US' ? 'Generating…' : '正在生成…')}
          </span>
        )}
        {footer != null && <footer>{footer}</footer>}
      </div>
    </article>
  );
});

export interface CodeBlockProps extends RootProps {
  children: string;
  lang?: string;
  onCopyCode?: (code: string) => void;
  copyLabel?: string;
}

export const CodeBlock = forwardRef<HTMLElement, CodeBlockProps>(function CodeBlock(
  { children, lang, onCopyCode, copyLabel, className, ...rest },
  ref,
) {
  const { locale, disabled } = useConfig();
  return (
    <figure {...rest} ref={ref} className={cx('ai-code-block', className)}>
      {(lang || onCopyCode) && (
        <figcaption>
          <bdi>{lang}</bdi>
          {onCopyCode && (
            <button type="button" disabled={disabled} onClick={() => onCopyCode(children)}>
              {copyLabel ?? (locale === 'en-US' ? 'Copy code' : '复制代码')}
            </button>
          )}
        </figcaption>
      )}
      <pre tabIndex={0} dir="ltr">
        <code>{children}</code>
      </pre>
    </figure>
  );
});

export interface MarkdownProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'dangerouslySetInnerHTML'> {
  children: string;
  onCopyCode?: CodeBlockProps['onCopyCode'];
  copyLabel?: string;
}

/** Text and triple-backtick fenced blocks only. Raw HTML and links stay literal. */
export const Markdown = forwardRef<HTMLDivElement, MarkdownProps>(function Markdown(
  { children, className, onCopyCode, copyLabel, ...rest },
  ref,
) {
  const blocks: ReactNode[] = [];
  const lines: string[] = [];
  let language: string | undefined;
  function flush() {
    if (!lines.length && language === undefined) return;
    const value = lines.join('\n');
    const key = blocks.length;
    blocks.push(
      language === undefined ? (
        <div key={key}>{value}</div>
      ) : (
        <CodeBlock key={key} lang={language} onCopyCode={onCopyCode} copyLabel={copyLabel}>
          {value}
        </CodeBlock>
      ),
    );
    lines.length = 0;
  }
  for (const line of children.split(/\r\n?|\n/)) {
    if (language === undefined) {
      const fence = /^```([\w.+#-]{0,32})[ \t]*$/.exec(line);
      if (fence) {
        flush();
        language = fence[1];
        continue;
      }
    } else if (/^```[ \t]*$/.test(line)) {
      flush();
      language = undefined;
      continue;
    }
    lines.push(line);
  }
  flush();
  return (
    <div {...rest} className={cx('ai-markdown', className)} ref={ref}>
      {blocks}
    </div>
  );
});
