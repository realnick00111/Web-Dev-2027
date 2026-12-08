'use client';

import { useEffect, useRef } from 'react';
import * as Blockly from 'blockly/core';
import 'blockly/blocks';
import * as En from 'blockly/msg/en';
import { rewardBlockDefs, rewardToolbox, toProgram, type BlockLike } from '@/lib/blocks/rewardBlocks';
import { clearBlocks, loadBlocks, saveBlocks } from '@/lib/progress';
import type { RewardProgram } from '@/lib/sim/program';
import type { LevelSetup } from '@/content/lessons';

Blockly.setLocale(En as unknown as { [key: string]: string });
// No "do" label inside if / else if blocks (loops keep theirs). Blockly skips empty labels.
Blockly.Msg['CONTROLS_IF_MSG_THEN'] = '';

// Warm, flat workspace that matches the rest of the site.
const theme = Blockly.Theme.defineTheme('jumpers', {
  name: 'jumpers',
  base: Blockly.Themes.Classic,
  componentStyles: {
    workspaceBackgroundColour: '#fffdf9',
    toolboxBackgroundColour: '#f6f1e7',
    toolboxForegroundColour: '#1e2933',
    flyoutBackgroundColour: '#efe8da',
    flyoutOpacity: 0.97,
    scrollbarColour: '#cfc5b2',
  },
  // A real font name: Blockly measures text on a canvas, which can't read CSS variables.
  fontStyle: { family: 'system-ui, "Segoe UI", sans-serif', weight: '600', size: 12 },
});

const OUR_BLOCKS = ['reward_change', 'reward_set', 'sense_check', 'sense_read', 'sense_move', 'sense_ahead'];

interface Props {
  levelId: number;
  setup: LevelSetup;
  onChange: (program: RewardProgram) => void;
  /** Bumped by the parent to reset the workspace to the level's starting blocks. */
  resetKey: number;
}

export default function BlockEditor({ levelId, setup, onChange, resetKey }: Props) {
  const divRef = useRef<HTMLDivElement>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!divRef.current) return;

    // Each level has its own sensor options, so (re)define our blocks for this level.
    for (const t of OUR_BLOCKS) delete (Blockly.Blocks as Record<string, unknown>)[t];
    Blockly.common.defineBlocksWithJsonArray(rewardBlockDefs(setup.sensors));

    const ws = Blockly.inject(divRef.current, {
      toolbox: rewardToolbox(setup.sensors),
      theme,
      // Icons and sounds are served from /public (copied from node_modules/blockly/media),
      // not Blockly's demo host, which browsers block.
      media: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/blockly-media/`,
      trashcan: true,
      scrollbars: true,
      move: { scrollbars: true, drag: true, wheel: true },
      zoom: { controls: true, startScale: 0.85 },
      renderer: 'zelos',
      grid: { spacing: 24, length: 2, colour: '#e7dfd0', snap: true },
    });

    const saved = resetKey === 0 ? loadBlocks(levelId) : null;
    if (resetKey !== 0) clearBlocks(levelId);
    try {
      Blockly.serialization.workspaces.load((saved ?? setup.starting) as object, ws);
    } catch {
      Blockly.serialization.workspaces.load(setup.starting, ws);
    }

    const emit = () => onChangeRef.current(toProgram(ws.getTopBlocks(true) as unknown as BlockLike[]));
    emit();

    ws.addChangeListener((e: Blockly.Events.Abstract) => {
      if (e.isUiEvent) return;
      emit();
      saveBlocks(levelId, Blockly.serialization.workspaces.save(ws));
    });

    const ro = new ResizeObserver(() => Blockly.svgResize(ws));
    ro.observe(divRef.current);

    return () => {
      ro.disconnect();
      ws.dispose();
    };
  }, [levelId, setup, resetKey]);

  return <div ref={divRef} className="h-full w-full" />;
}
