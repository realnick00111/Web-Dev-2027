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
// No "do" label on if blocks.
Blockly.Msg['CONTROLS_IF_MSG_THEN'] = '';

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
  // Blockly measures text on a canvas, so this has to be a real font name, not a CSS variable.
  fontStyle: { family: 'system-ui, "Segoe UI", sans-serif', weight: '600', size: 12 },
});

const OUR_BLOCKS = ['reward_change', 'reward_set', 'sense_check', 'sense_read', 'sense_move', 'sense_ahead'];

interface Props {
  levelId: number;
  setup: LevelSetup;
  onChange: (program: RewardProgram) => void;
  resetKey: number;
}

export default function BlockEditor({ levelId, setup, onChange, resetKey }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!containerRef.current) return;

    // Sensor options differ per level, so the blocks are defined again for each one.
    for (const type of OUR_BLOCKS) delete (Blockly.Blocks as Record<string, unknown>)[type];
    Blockly.common.defineBlocksWithJsonArray(rewardBlockDefs(setup.sensors));

    const workspace = Blockly.inject(containerRef.current, {
      toolbox: rewardToolbox(setup.sensors),
      theme,
      // Served from /public because browsers block Blockly's own media host.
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
      Blockly.serialization.workspaces.load((saved ?? setup.starting) as object, workspace);
    } catch {
      Blockly.serialization.workspaces.load(setup.starting, workspace);
    }

    const sendProgram = () => onChangeRef.current(toProgram(workspace.getTopBlocks(true) as unknown as BlockLike[]));
    sendProgram();

    workspace.addChangeListener((event: Blockly.Events.Abstract) => {
      if (event.isUiEvent) return;
      sendProgram();
      saveBlocks(levelId, Blockly.serialization.workspaces.save(workspace));
    });

    const resizeWatcher = new ResizeObserver(() => Blockly.svgResize(workspace));
    resizeWatcher.observe(containerRef.current);

    return () => {
      resizeWatcher.disconnect();
      workspace.dispose();
    };
  }, [levelId, setup, resetKey]);

  return <div ref={containerRef} className="h-full w-full" />;
}
