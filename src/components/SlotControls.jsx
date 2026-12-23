import { PAYLINES } from '../slotLogic';

const BET_STEPS = [1, 5, 10, 25, 50, 100];

export default function SlotControls({
  bet = 10,
  onBetChange = () => {},
  isSpinning = false,
  autoSpinsLeft = 0,
  onStartAutoSpin = () => {},
  onStopAutoSpin = () => {},
  isTurbo = false,
  onToggleTurbo = () => {},
  isMuted = false,
  onToggleMute = () => {},
  isFullscreen = false,
  onToggleFullscreen = () => {},
  onOpenPaytable = () => {},
  balance = 0,
  selectedPaylines = PAYLINES.map(({ id }) => id),
  onTogglePayline = () => {},
  totalBet = bet,
}) {
  const handleDecreaseBet = () => {
    const prevSteps = BET_STEPS.filter((value) => value < bet);
    if (prevSteps.length > 0) {
      onBetChange(prevSteps[prevSteps.length - 1]);
    } else if (bet > 1) {
      onBetChange(Math.max(1, bet - 1));
    }
  };

  const handleIncreaseBet = () => {
    const nextStep = BET_STEPS.find((value) => value > bet);
    if (nextStep) {
      onBetChange(nextStep);
    } else {
      onBetChange(bet + 10);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '10px',
        padding: '10px 14px',
        backgroundColor: '#14141c',
        border: '1px solid #2b2b3a',
        borderRadius: '10px',
        color: '#ffffff',
        fontSize: '13px',
      }}
    >
      {/* Bet Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <button
          type="button"
          onClick={handleDecreaseBet}
          disabled={isSpinning || bet <= 1}
          style={{
            padding: '6px 10px',
            borderRadius: '6px',
            border: '1px solid #3c3c52',
            backgroundColor: '#222230',
            color: '#fff',
            cursor: isSpinning || bet <= 1 ? 'not-allowed' : 'pointer',
          }}
        >
          -
        </button>

        <span style={{ minWidth: '85px', textAlign: 'center', fontWeight: 'bold' }}>
          Bet: {bet.toLocaleString('sv-SE')}
        </span>

        <button
          type="button"
          onClick={handleIncreaseBet}
          disabled={isSpinning}
          style={{
            padding: '6px 10px',
            borderRadius: '6px',
            border: '1px solid #3c3c52',
            backgroundColor: '#222230',
            color: '#fff',
            cursor: isSpinning ? 'not-allowed' : 'pointer',
          }}
        >
          +
        </button>
      </div>

      {/* Paylines Toggle (1 - 9) */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
        <span style={{ color: '#aaa', marginRight: '4px' }}>Lines:</span>
        {PAYLINES.map((line) => {
          const active = selectedPaylines.includes(line.id);
          return (
            <button
              key={line.id}
              type="button"
              onClick={() => onTogglePayline(line.id)}
              disabled={isSpinning}
              style={{
                width: '24px',
                height: '24px',
                borderRadius: '5px',
                border: active ? `1px solid ${line.color}` : '1px solid #333344',
                backgroundColor: active ? '#28283a' : '#181822',
                color: active ? line.color : '#777',
                fontWeight: 'bold',
                fontSize: '11px',
                cursor: isSpinning ? 'not-allowed' : 'pointer',
              }}
            >
              {line.id}
            </button>
          );
        })}
      </div>

      {/* Auto Spin & Mode Toggles */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
        {autoSpinsLeft > 0 ? (
          <button
            type="button"
            onClick={onStopAutoSpin}
            style={{
              padding: '6px 10px',
              borderRadius: '6px',
              border: '1px solid #ff4d6d',
              backgroundColor: '#4a1522',
              color: '#ff99ac',
              fontWeight: 'bold',
              cursor: 'pointer',
            }}
          >
            Stop Auto ({autoSpinsLeft})
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onStartAutoSpin(10)}
            disabled={isSpinning}
            style={{
              padding: '6px 10px',
              borderRadius: '6px',
              border: '1px solid #3c3c52',
              backgroundColor: '#222230',
              color: '#fff',
              cursor: isSpinning ? 'not-allowed' : 'pointer',
            }}
          >
            Auto 10
          </button>
        )}

        <button
          type="button"
          onClick={onToggleTurbo}
          style={{
            padding: '6px 10px',
            borderRadius: '6px',
            border: isTurbo ? '1px solid #00ff88' : '1px solid #3c3c52',
            backgroundColor: isTurbo ? '#123828' : '#222230',
            color: isTurbo ? '#00ff88' : '#fff',
            cursor: 'pointer',
          }}
        >
          Turbo
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          style={{
            padding: '6px 10px',
            borderRadius: '6px',
            border: '1px solid #3c3c52',
            backgroundColor: '#222230',
            color: '#fff',
            cursor: 'pointer',
          }}
        >
          {isMuted ? 'Unmute' : 'Mute'}
        </button>

        <button
          type="button"
          onClick={onOpenPaytable}
          style={{
            padding: '6px 10px',
            borderRadius: '6px',
            border: '1px solid #3c3c52',
            backgroundColor: '#222230',
            color: '#00ff88',
            fontWeight: 'bold',
            cursor: 'pointer',
          }}
        >
          Paytable
        </button>

        <button
          type="button"
          onClick={onToggleFullscreen}
          style={{
            padding: '6px 10px',
            borderRadius: '6px',
            border: '1px solid #3c3c52',
            backgroundColor: '#222230',
            color: '#fff',
            cursor: 'pointer',
          }}
        >
          {isFullscreen ? 'Exit Full' : 'Fullscreen'}
        </button>
      </div>

      {/* Balance & Total Bet */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontWeight: 'bold' }}>
        <span>Total Bet: {totalBet.toLocaleString('sv-SE')}</span>
        <span style={{ color: '#00ff88' }}>Balance: {balance.toLocaleString('sv-SE')}</span>
      </div>
    </div>
  );
}