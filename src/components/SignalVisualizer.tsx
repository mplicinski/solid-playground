import { For, createEffect, createSignal, onCleanup } from 'solid-js';

export type SignalType =
  | 'add'
  | 'subtract'
  | 'multiply'
  | 'divide'
  | 'reset'
  | 'color';

export type SignalPulse = {
  id: number;
  type: SignalType;
  strength: number;
};

type SignalVisualizerProps = {
  pulse: SignalPulse | null;
};

const BAR_COUNT = 56;
const CENTER = Math.floor(BAR_COUNT / 2);
const IDLE_HEIGHT = 0;

const SignalVisualizer = (props: SignalVisualizerProps) => {
  let timeouts: number[] = [];

  const clearTimers = () => {
    timeouts.forEach((id) => window.clearTimeout(id));
    timeouts = [];
  };

  const buildIdleHeights = () =>
    Array.from({ length: BAR_COUNT }, () => IDLE_HEIGHT);

  const [heights, setHeights] = createSignal<number[]>(buildIdleHeights());
  const [activeBars, setActiveBars] = createSignal<boolean[]>(
    Array.from({ length: BAR_COUNT }, () => false),
  );

  const getShapeValue = (
    type: SignalType,
    distance: number,
    strength: number,
  ) => {
    const gaussian = Math.exp(-(distance * distance) / 30);
    const mediumGaussian = Math.exp(-(distance * distance) / 55);
    const wideGaussian = Math.exp(-(distance * distance) / 110);

    switch (type) {
      case 'add':
        return 50 * gaussian * strength;

      case 'subtract':
        return -240 * gaussian * strength + 250 * mediumGaussian * strength;

      case 'multiply':
        return 95 * wideGaussian * strength;

      case 'divide': {
        const shoulderDistance = Math.abs(distance - 8);
        const shoulder = Math.exp(-(shoulderDistance * shoulderDistance) / 16);
        return -16 * gaussian * strength + 60 * shoulder * strength;
      }

      case 'reset':
        return 42 * wideGaussian * strength + 20 * strength;

      case 'color': {
        const wave = Math.cos(distance * 0.9);
        return (18 + 14 * wave) * strength;
      }
    }
  };

  const updateBar = (index: number, height: number, active: boolean) => {
    setHeights((prev) => {
      const next = [...prev];
      next[index] = Math.max(0, height);
      return next;
    });

    setActiveBars((prev) => {
      const next = [...prev];
      next[index] = active;
      return next;
    });
  };

  createEffect(() => {
    const pulse = props.pulse;
    if (!pulse) return;

    clearTimers();

    const idleHeights = buildIdleHeights();

    for (let i = 0; i < BAR_COUNT; i++) {
      const distance = Math.abs(i - CENTER);
      const riseDelay = distance * 14;
      const fallDelay = 260 + distance * 14;

      const shapedHeight =
        idleHeights[i] + getShapeValue(pulse.type, distance, pulse.strength);

      timeouts.push(
        window.setTimeout(() => {
          updateBar(i, shapedHeight, true);
        }, riseDelay),
      );

      timeouts.push(
        window.setTimeout(() => {
          updateBar(i, idleHeights[i], false);
        }, fallDelay),
      );
    }
  });

  onCleanup(() => {
    clearTimers();
  });

  return (
    <div class="pointer-events-none absolute inset-x-0 bottom-0 flex h-80 items-end overflow-hidden">
      <div class="bg-white/8 absolute bottom-0 left-0 right-0 h-px" />

      <div class="flex w-full items-end justify-between px-0">
        <For each={heights()}>
          {(height, index) => {
            const isActive = activeBars()[index()] ?? false;

            return (
              <div
                class="rounded-t-sm border transition-[height,background-color,border-color,box-shadow,opacity] duration-300 ease-out"
                classList={{
                  'border-white/20 bg-white/10 shadow-[0_0_10px_rgba(255,255,255,0.05)]':
                    !isActive,
                  'border-white/35 bg-white/18 shadow-[0_0_18px_rgba(255,255,255,0.10)]':
                    isActive,
                }}
                style={{
                  height: `${height}px`,
                  width: `calc(100% / ${BAR_COUNT} - 2px)`,
                }}
              />
            );
          }}
        </For>
      </div>
    </div>
  );
};

export default SignalVisualizer;
