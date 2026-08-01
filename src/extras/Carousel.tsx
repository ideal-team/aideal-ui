import {
  Children,
  forwardRef,
  useState,
  useImperativeHandle,
  useEffect,
  type ComponentPropsWithoutRef,
} from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';
export interface CarouselRef {
  next: () => void;
  prev: () => void;
  goTo: (index: number) => void;
}
export interface CarouselProps extends ComponentPropsWithoutRef<'section'> {
  label: string;
  initialSlide?: number;
  autoplay?: boolean;
  autoplaySpeed?: number;
  arrows?: boolean;
  dots?: boolean;
  afterChange?: (index: number) => void;
}
export const Carousel = forwardRef<CarouselRef, CarouselProps>(function Carousel(
  {
    label,
    initialSlide = 0,
    autoplay = false,
    autoplaySpeed = 5000,
    arrows = true,
    dots = true,
    children,
    afterChange,
    className,
    onFocus,
    onMouseEnter,
    onMouseLeave,
    ...p
  },
  ref,
) {
  const { locale, disabled } = useConfig();
  const en = locale === 'en-US';
  const slides = Children.toArray(children);
  const size = slides.length;
  const [position, set] = useState(initialSlide);
  const [paused, pause] = useState(false);
  const [hover, over] = useState(false);
  const [reduced, reduce] = useState(true);
  const [hidden, hide] = useState(false);
  const index = Math.max(0, Math.min(size - 1, position));
  function goTo(n: number) {
    if (!size || !Number.isSafeInteger(n) || disabled) return;
    const target = ((n % size) + size) % size;
    if (target === index) return;
    set(target);
    afterChange?.(target);
  }
  function next() {
    goTo(index + 1);
  }
  function prev() {
    goTo(index - 1);
  }
  useImperativeHandle(ref, () => ({ goTo, next, prev }));
  useEffect(() => {
    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const update = () => {
      reduce(!!motion?.matches);
      hide(document.hidden);
    };
    motion?.addEventListener?.('change', update);
    document.addEventListener('visibilitychange', update);
    update();
    return () => {
      motion?.removeEventListener?.('change', update);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  const automatic = autoplay && size > 1 && !reduced && !disabled;
  const moving = automatic && !paused && !hover && !hidden;
  useEffect(() => {
    if (!moving) return;
    const timer = setTimeout(next, autoplaySpeed);
    return () => clearTimeout(timer);
  }, [moving, autoplaySpeed, index, size, afterChange]);
  if (
    !Number.isSafeInteger(initialSlide) ||
    !Number.isFinite(autoplaySpeed) ||
    autoplaySpeed < 1000 ||
    autoplaySpeed > 2147483647
  )
    throw new RangeError('Use an integer slide and a delay from 1000 to 2147483647 ms');
  if (!size) return null;
  return (
    <section
      {...p}
      className={cx('ai-carousel', className)}
      role="region"
      aria-label={label}
      aria-roledescription={en ? 'carousel' : '轮播'}
      onFocus={(e) => {
        onFocus?.(e);
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) pause(true);
      }}
      onMouseEnter={(e) => {
        onMouseEnter?.(e);
        over(true);
      }}
      onMouseLeave={(e) => {
        onMouseLeave?.(e);
        over(false);
      }}
    >
      {automatic && (
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => pause((x) => !x)}
        >
          {paused ? (en ? 'Play' : '播放') : en ? 'Pause' : '暂停'}
        </button>
      )}
      <div aria-live={moving ? 'off' : 'polite'} aria-atomic>
        {slides.map((slide, i) => (
          <div
            hidden={i !== index}
            key={i}
            role="group"
            aria-label={en ? i + 1 + ' of ' + size : '第 ' + (i + 1) + ' 张，共 ' + size + ' 张'}
          >
            {slide}
          </div>
        ))}
      </div>
      {size > 1 && (
        <div className="ai-carousel-nav">
          {arrows && (
            <button type="button" onClick={prev} disabled={disabled}>
              {en ? 'Previous' : '上一张'}
            </button>
          )}
          {dots &&
            slides.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-current={i === index ? 'step' : undefined}
                onClick={() => goTo(i)}
                disabled={disabled}
              >
                {i + 1}
              </button>
            ))}
          {arrows && (
            <button type="button" onClick={next} disabled={disabled}>
              {en ? 'Next' : '下一张'}
            </button>
          )}
        </div>
      )}
    </section>
  );
});
