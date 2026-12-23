'use client';

import React, { useEffect, useState } from 'react';
import {
  DEFAULT_GAME_ROOMS,
  GameRoomConfig,
  PLAYER_BALANCE_STORAGE_KEY,
  loadGameRooms,
  saveGameRooms,
} from '@/app/lib/game-config';

type DepositWithdrawRequest = {
  id: string;
  username: string;
  type: 'DEPOSIT' | 'WITHDRAW';
  amount: number;
  method: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
};

const INITIAL_REQUESTS: DepositWithdrawRequest[] = [
  {
    id: 'REQ-101',
    username: 'VIP_1',
    type: 'DEPOSIT',
    amount: 500,
    method: 'KBZPay / Wave',
    status: 'PENDING',
  },
  {
    id: 'REQ-102',
    username: 'VIP_1',
    type: 'WITHDRAW',
    amount: 200,
    method: 'USDT (TRC20)',
    status: 'PENDING',
  },
];

export default function AdminPage() {
  const [rooms, setRooms] = useState<GameRoomConfig[]>(DEFAULT_GAME_ROOMS);
  const [balance, setBalance] = useState<number>(1000);
  const [adjustAmt, setAdjustAmt] = useState<string>('500');
  const [requests, setRequests] =
    useState<DepositWithdrawRequest[]>(INITIAL_REQUESTS);
  const [notice, setNotice] = useState<string>('');

  useEffect(() => {
    setRooms(loadGameRooms());
    try {
      const savedBal = window.localStorage.getItem(PLAYER_BALANCE_STORAGE_KEY);
      if (savedBal !== null) {
        setBalance(Math.max(0, Number(savedBal) || 0));
      }
    } catch {
      // storage fallback
    }
  }, []);

  const updateRoom = (id: string, patch: Partial<GameRoomConfig>) => {
    setRooms((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...patch } : r))
    );
  };

  const handleSave = () => {
    saveGameRooms(rooms);
    try {
      window.localStorage.setItem(PLAYER_BALANCE_STORAGE_KEY, String(balance));
    } catch {
      // storage fallback
    }
    setNotice('သိမ်းဆည်းပြီးပါပြီ (Saved)');
    setTimeout(() => setNotice(''), 2500);
  };

  const handleAdjustBalance = (delta: number) => {
    const nextBal = Math.max(0, balance + delta);
    setBalance(nextBal);
    try {
      window.localStorage.setItem(PLAYER_BALANCE_STORAGE_KEY, String(nextBal));
    } catch {
      // storage fallback
    }
  };

  const handleReviewRequest = (
    reqId: string,
    decision: 'APPROVED' | 'REJECTED'
  ) => {
    setRequests((prev) =>
      prev.map((req) => {
        if (req.id !== reqId || req.status !== 'PENDING') return req;

        if (decision === 'APPROVED') {
          if (req.type === 'DEPOSIT') {
            handleAdjustBalance(req.amount);
          } else if (req.type === 'WITHDRAW') {
            handleAdjustBalance(-req.amount);
          }
        }
        return { ...req, status: decision };
      })
    );
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white p-4 md:p-6 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-500/30 pb-4">
        <div>
          <h1 className="text-xl font-black text-amber-300">
            777 ADMIN CONTROL PANEL
          </h1>
          <p className="text-xs text-zinc-400">
            ဂိမ်းအခန်းများ၊ ပုံ၊ လောင်းကြေး၊ Balance နှင့် Deposit/Withdraw စီမံရန်
          </p>
        </div>

        <div className="flex items-center gap-2">
          {notice && (
            <span className="text-xs font-bold text-emerald-400">{notice}</span>
          )}
          <a
            href="/?view=home"
            className="px-3 py-1.5 rounded-lg bg-zinc-800 border border-zinc-700 text-xs font-bold"
          >
            ← Lobby
          </a>
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-1.5 rounded-lg bg-amber-400 text-black text-xs font-black"
          >
            Save Changes
          </button>
        </div>
      </header>

      {/* Player Balance Control */}
      <section className="bg-zinc-900 border border-amber-500/30 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-zinc-400">Player Balance</div>
          <div className="text-2xl font-black text-emerald-400">
            ${balance.toLocaleString()}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="number"
            value={adjustAmt}
            onChange={(e) => setAdjustAmt(e.target.value)}
            className="w-28 px-3 py-1.5 rounded-lg bg-black border border-zinc-700 text-sm"
          />
          <button
            type="button"
            onClick={() =>
              handleAdjustBalance(Math.max(0, Number(adjustAmt) || 0))
            }
            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-xs font-black"
          >
            + Credit
          </button>
          <button
            type="button"
            onClick={() =>
              handleAdjustBalance(-Math.max(0, Number(adjustAmt) || 0))
            }
            className="px-3 py-1.5 rounded-lg bg-rose-600 text-xs font-black"
          >
            - Deduct
          </button>
        </div>
      </section>

      {/* Deposit / Withdraw Approval */}
      <section className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-3">
        <h2 className="text-sm font-black text-amber-300">
          Deposit / Withdraw Requests
        </h2>

        <div className="space-y-2">
          {requests.map((req) => (
            <div
              key={req.id}
              className="flex flex-wrap items-center justify-between gap-3 bg-black/60 border border-zinc-800 rounded-lg p-3 text-xs"
            >
              <div>
                <span className="font-black text-white">{req.id}</span> •{' '}
                <span className="text-amber-300">{req.username}</span> •{' '}
                <span
                  className={
                    req.type === 'DEPOSIT'
                      ? 'text-emerald-400 font-bold'
                      : 'text-rose-400 font-bold'
                  }
                >
                  {req.type} ${req.amount.toLocaleString()}
                </span>{' '}
                <span className="text-zinc-400">({req.method})</span>
              </div>

              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-zinc-800 text-[11px] font-bold">
                  {req.status}
                </span>
                {req.status === 'PENDING' && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleReviewRequest(req.id, 'APPROVED')}
                      className="px-2.5 py-1 rounded bg-emerald-600 font-black"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReviewRequest(req.id, 'REJECTED')}
                      className="px-2.5 py-1 rounded bg-rose-600 font-black"
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Game Rooms Config */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {rooms.map((room) => (
          <div
            key={room.id}
            className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-black text-amber-300 text-sm truncate">
                {room.title}
              </span>
              <button
                type="button"
                onClick={() => updateRoom(room.id, { isActive: !room.isActive })}
                className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                  room.isActive
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                }`}
              >
                {room.isActive ? 'ACTIVE' : 'OFF'}
              </button>
            </div>

            {room.imageUrl && (
              <div className="h-24 w-full overflow-hidden rounded-lg border border-zinc-800 bg-black">
                <img
                  src={room.imageUrl}
                  alt={room.title}
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            <div className="space-y-2 text-xs">
              <label className="block">
                <span className="text-zinc-400">Room Image URL</span>
                <input
                  type="text"
                  value={room.imageUrl}
                  onChange={(e) =>
                    updateRoom(room.id, { imageUrl: e.target.value })
                  }
                  className="mt-1 w-full px-2.5 py-1 rounded bg-black border border-zinc-700"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-zinc-400">Min Bet</span>
                  <input
                    type="number"
                    min={1}
                    value={room.minBet}
                    onChange={(e) =>
                      updateRoom(room.id, {
                        minBet: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="mt-1 w-full px-2.5 py-1 rounded bg-black border border-zinc-700"
                  />
                </label>

                <label className="block">
                  <span className="text-zinc-400">Max Bet</span>
                  <input
                    type="number"
                    min={1}
                    value={room.maxBet}
                    onChange={(e) =>
                      updateRoom(room.id, {
                        maxBet: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="mt-1 w-full px-2.5 py-1 rounded bg-black border border-zinc-700"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-zinc-400">Win Chance (%)</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={room.winChancePct}
                  onChange={(e) =>
                    updateRoom(room.id, {
                      winChancePct: Math.min(
                        100,
                        Math.max(0, Number(e.target.value) || 0)
                      ),
                    })
                  }
                  className="mt-1 w-full px-2.5 py-1 rounded bg-black border border-zinc-700"
                />
              </label>

              <label className="block">
                <span className="text-zinc-400">Win Multiplier (x)</span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={room.winMultiplier}
                  onChange={(e) =>
                    updateRoom(room.id, {
                      winMultiplier: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="mt-1 w-full px-2.5 py-1 rounded bg-black border border-zinc-700"
                />
              </label>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}