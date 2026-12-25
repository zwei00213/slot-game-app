'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import IframeGameWrapper from '@/components/IframeGameWrapper';

export default function DemoCascadePage() {
  const router = useRouter();
  const [coins, setCoins] = useState<number>(1208);
  const [betAmount, setBetAmount] = useState<number>(50);

  return (
    <IframeGameWrapper
      src="/games/demo-cascade/index.html"
      title="Demo Cascade Wrapper"
      coins={coins}
      betAmount={betAmount}
      onCoinsChange={setCoins}
      onBetChange={setBetAmount}
      onBackToLobby={() => router.push('/')}
    />
  );
}