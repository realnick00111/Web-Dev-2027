'use client';

import { useEffect, useRef } from 'react';
import * as Blockly from 'blockly/core';
import 'blockly/blocks';
import * as En from 'blockly/msg/en';
import { fitnessBlockDef } from '@/lib/blocks/fitnessBlocks';
import { rewardBlockDef } from '@/lib/blocks/rewardBlocks';
import { toFitnessRules, toRewardRules } from '@/lib/blocks/toRules';
import { clearBlocks, loadBlocks, saveBlocks } from '@/lib/progress';
import type { FitnessRule, RewardRule } from '@/lib/sim/types';
import type { LevelSetup } from '@/content/lessons';

Blockly.setLocale(En as unknown as { [key: string]: string });

interface Props {
  levelId: number;
  method: 'q' | 'ga';
  setup: LevelSetup;
  onChange: (rules: RewardRule[] | FitnessRule[]) => void;
  /** Bumped by the parent to reset the workspace to the level's starting blocks. */
  resetKey: number;
}

export default function BlockEditor({ levelId, method, setup, onChange, resetKey }: Props) {
  const divRef = useRef<HTMLDivElement>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!divRef.current) return;
    const type = method === 'q' ? 'reward_rule' : 'fitness_rule';
    const fieldA = method === 'q' ? 'EVENT' : 'MEASURE';
    const fieldN = method === 'q' ? 'VALUE' : 'WEIGHT';

    // Each level has its own dropdown options, so (re)define the block for this level.
    const def = method === 'q' ? rewardBlockDef(setup.events ?? []) : fitnessBlockDef(setup.measures ?? []);
    delete (Blockly.Blocks as Record<string, unknown>)[type];
    Blockly.common.defineBlocksWithJsonArray([def]);

    const ws = Blockly.inject(divRef.current, {
      toolbox: {
        kind: 'flyoutToolbox',
        contents: setup.toolbox.map((b) => ({ kind: 'block', type, fields: { [fieldA]: b.a, [fieldN]: b.n } })),
      },
      // The panel is narrow, so the toolbox is a scrolling strip along the top instead of covering the workspace.
      horizontalLayout: true,
      toolboxPosition: 'start',
      // Icons and sounds are served from /public (copied from node_modules/blockly/media),
      // not Blockly's demo host, which browsers block.
      media: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/blockly-media/`,
      trashcan: true,
      scrollbars: true,
      move: { scrollbars: true, drag: true, wheel: true },
      zoom: { controls: true, startScale: 0.9 },
      renderer: 'zelos',
    });

    const starting = {
      blocks: {
        languageVersion: 0,
        blocks: setup.starting.map((b, i) => ({ type, x: 10, y: 10 + i * 60, fields: { [fieldA]: b.a, [fieldN]: b.n } })),
      },
    };

    const saved = resetKey === 0 ? loadBlocks(levelId) : null;
    if (resetKey !== 0) clearBlocks(levelId);
    try {
      Blockly.serialization.workspaces.load((saved ?? starting) as object, ws);
    } catch {
      Blockly.serialization.workspaces.load(starting, ws);
    }

    const emit = () => {
      const blocks = ws.getAllBlocks(false);
      onChangeRef.current(method === 'q' ? toRewardRules(blocks) : toFitnessRules(blocks));
    };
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
  }, [levelId, method, setup, resetKey]);

  return <div ref={divRef} className="h-full w-full" />;
}
