import { useState, useEffect, useCallback } from 'react';

// ─── Blockchain Core ───────────────────────────────────────────────────────────

function simpleHash(str) {
  let hash = 0n;
  const big = BigInt('0x' + 'deadbeef1337cafe');
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31n + BigInt(str.charCodeAt(i))) % 2n ** 256n;
    hash = (hash ^ big) % 2n ** 256n;
  }
  return hash.toString(16).padStart(64, '0');
}

function createBlock(index, previousHash, transactions, timestamp) {
  const data = JSON.stringify({ index, previousHash, transactions, timestamp });
  const hash = simpleHash(data + previousHash + index);
  return { index, previousHash, transactions, timestamp, hash };
}

function createGenesisBlock() {
  return createBlock(0, '0'.repeat(64), [], Date.now());
}

function isChainValid(chain) {
  for (let i = 1; i < chain.length; i++) {
    const current = chain[i];
    const previous = chain[i - 1];
    const recalculated = simpleHash(
      JSON.stringify({
        index: current.index,
        previousHash: current.previousHash,
        transactions: current.transactions,
        timestamp: current.timestamp,
      }) +
        current.previousHash +
        current.index
    );
    if (current.hash !== recalculated) return false;
    if (current.previousHash !== previous.hash) return false;
  }
  return true;
}

// ─── Data ──────────────────────────────────────────────────────────────────────

const INITIAL_CANDIDATES = [
  {
    id: 1,
    name: 'Aaditi Sharma',
    party: 'Progressive Alliance',
    symbol: '🌱',
    color: '#22c55e',
  },
  {
    id: 2,
    name: 'Rajiv Mehta',
    party: 'National Front',
    symbol: '🔥',
    color: '#f97316',
  },
  {
    id: 3,
    name: 'Priya Nair',
    party: "People's Voice",
    symbol: '⚡',
    color: '#a855f7',
  },
  {
    id: 4,
    name: 'Suresh Kumar',
    party: 'Unity Party',
    symbol: '🌊',
    color: '#3b82f6',
  },
];

const REGISTERED_VOTERS = [
  { id: 'VOTER001', name: 'Ananya Iyer', voted: false },
  { id: 'VOTER002', name: 'Kiran Patel', voted: false },
  { id: 'VOTER003', name: 'Mohan Das', voted: false },
  { id: 'VOTER004', name: 'Sneha Reddy', voted: false },
  { id: 'VOTER005', name: 'Arjun Singh', voted: false },
  { id: 'VOTER006', name: 'Divya Menon', voted: false },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function BlockchainEVM() {
  const [blockchain, setBlockchain] = useState([createGenesisBlock()]);
  const [voters, setVoters] = useState(REGISTERED_VOTERS);
  const [candidates] = useState(INITIAL_CANDIDATES);
  const [page, setPage] = useState('auth'); // auth | vote | results | explorer | admin
  const [currentVoter, setCurrentVoter] = useState(null);
  const [voterId, setVoterId] = useState('');
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [authError, setAuthError] = useState('');
  const [voteConfirmed, setVoteConfirmed] = useState(false);
  const [showTxHash, setShowTxHash] = useState('');
  const [isChainOk, setIsChainOk] = useState(true);
  const [activeBlock, setActiveBlock] = useState(null);
  const [adminKey, setAdminKey] = useState('');
  const [adminAuth, setAdminAuth] = useState(false);
  const [notification, setNotification] = useState(null);
  const [pendingTx, setPendingTx] = useState([]);
  const [miningAnimation, setMiningAnimation] = useState(false);

  const notify = (msg, type = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const getTallies = useCallback(() => {
    const tally = {};
    candidates.forEach((c) => (tally[c.id] = 0));
    blockchain.forEach((block) => {
      block.transactions.forEach((tx) => {
        if (tally[tx.candidateId] !== undefined) tally[tx.candidateId]++;
      });
    });
    return tally;
  }, [blockchain, candidates]);

  const totalVotes = Object.values(getTallies()).reduce((a, b) => a + b, 0);

  const handleAuth = () => {
    setAuthError('');
    const voter = voters.find((v) => v.id === voterId.trim().toUpperCase());
    if (!voter) return setAuthError('❌ Voter ID not found in registry.');
    if (voter.voted)
      return setAuthError('⚠️ This voter has already cast their vote.');
    setCurrentVoter(voter);
    setPage('vote');
    setVoteConfirmed(false);
    setSelectedCandidate(null);
  };

  const handleVote = () => {
    if (!selectedCandidate || !currentVoter) return;
    const tx = {
      voterId: currentVoter.id,
      candidateId: selectedCandidate.id,
      candidateName: selectedCandidate.name,
      timestamp: Date.now(),
      txHash: simpleHash(currentVoter.id + selectedCandidate.id + Date.now()),
    };

    setPendingTx([tx]);
    setMiningAnimation(true);

    setTimeout(() => {
      const last = blockchain[blockchain.length - 1];
      const newBlock = createBlock(
        blockchain.length,
        last.hash,
        [tx],
        Date.now()
      );

      setBlockchain((prev) => {
        const updated = [...prev, newBlock];
        setIsChainOk(isChainValid(updated));
        return updated;
      });

      setVoters((prev) =>
        prev.map((v) => (v.id === currentVoter.id ? { ...v, voted: true } : v))
      );

      setShowTxHash(tx.txHash);
      setVoteConfirmed(true);
      setMiningAnimation(false);
      setPendingTx([]);
      notify('✅ Vote recorded on blockchain!');
    }, 2000);
  };

  const handleLogout = () => {
    setCurrentVoter(null);
    setVoterId('');
    setPage('auth');
    setVoteConfirmed(false);
    setSelectedCandidate(null);
    setShowTxHash('');
  };

  const styles = {
    root: {
      minHeight: '100vh',
      background: '#050a0e',
      fontFamily: "'Courier New', monospace",
      color: '#e0ffe8',
      position: 'relative',
      overflow: 'hidden',
    },
    grid: {
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      backgroundImage: `
        linear-gradient(rgba(0,255,100,0.03) 1px, transparent 1px),
        linear-gradient(90deg, rgba(0,255,100,0.03) 1px, transparent 1px)
      `,
      backgroundSize: '40px 40px',
      pointerEvents: 'none',
      zIndex: 0,
    },
    scanline: {
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      background:
        'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.05) 2px, rgba(0,0,0,0.05) 4px)',
      pointerEvents: 'none',
      zIndex: 0,
    },
    content: {
      position: 'relative',
      zIndex: 1,
      maxWidth: 900,
      margin: '0 auto',
      padding: '20px 16px',
      paddingBottom: 80,
    },
    header: {
      borderBottom: '1px solid rgba(0,255,100,0.2)',
      paddingBottom: 16,
      marginBottom: 24,
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 12,
    },
    logo: {
      display: 'flex',
      alignItems: 'center',
      gap: 12,
    },
    logoBox: {
      width: 44,
      height: 44,
      background: 'linear-gradient(135deg, #00ff64, #00cc50)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: 22,
      borderRadius: 6,
      boxShadow: '0 0 20px rgba(0,255,100,0.4)',
    },
    title: {
      fontSize: 20,
      fontWeight: 'bold',
      color: '#00ff64',
      letterSpacing: 2,
    },
    subtitle: { fontSize: 10, color: '#666', letterSpacing: 3 },
    chainStatus: {
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      padding: '6px 14px',
      border: `1px solid ${
        isChainOk ? 'rgba(0,255,100,0.3)' : 'rgba(255,50,50,0.3)'
      }`,
      borderRadius: 4,
      background: isChainOk ? 'rgba(0,255,100,0.05)' : 'rgba(255,50,50,0.05)',
      fontSize: 11,
      color: isChainOk ? '#00ff64' : '#ff4444',
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: '50%',
      background: isChainOk ? '#00ff64' : '#ff4444',
      animation: 'pulse 1.5s infinite',
    },
    nav: {
      display: 'flex',
      gap: 4,
      marginBottom: 28,
      flexWrap: 'wrap',
    },
    navBtn: (active) => ({
      padding: '8px 16px',
      background: active ? 'rgba(0,255,100,0.15)' : 'transparent',
      border: `1px solid ${active ? '#00ff64' : 'rgba(0,255,100,0.2)'}`,
      color: active ? '#00ff64' : '#556',
      cursor: 'pointer',
      fontSize: 11,
      letterSpacing: 2,
      borderRadius: 4,
      transition: 'all 0.2s',
    }),
    card: {
      background: 'rgba(0,20,10,0.8)',
      border: '1px solid rgba(0,255,100,0.15)',
      borderRadius: 8,
      padding: 24,
      marginBottom: 16,
    },
    input: {
      width: '100%',
      background: 'rgba(0,255,100,0.05)',
      border: '1px solid rgba(0,255,100,0.3)',
      borderRadius: 6,
      padding: '12px 16px',
      color: '#00ff64',
      fontFamily: "'Courier New', monospace",
      fontSize: 14,
      outline: 'none',
      letterSpacing: 2,
      boxSizing: 'border-box',
    },
    btn: (variant = 'primary') => ({
      padding: '12px 28px',
      background:
        variant === 'primary'
          ? 'linear-gradient(135deg, #00ff64, #00cc50)'
          : variant === 'danger'
          ? 'rgba(255,50,50,0.15)'
          : 'rgba(0,255,100,0.08)',
      border:
        variant === 'primary'
          ? 'none'
          : variant === 'danger'
          ? '1px solid rgba(255,50,50,0.4)'
          : '1px solid rgba(0,255,100,0.3)',
      borderRadius: 6,
      color:
        variant === 'primary'
          ? '#000'
          : variant === 'danger'
          ? '#ff6666'
          : '#00ff64',
      cursor: 'pointer',
      fontFamily: "'Courier New', monospace",
      fontWeight: 'bold',
      fontSize: 13,
      letterSpacing: 2,
      transition: 'all 0.2s',
      width: '100%',
    }),
    candidateCard: (selected, color) => ({
      border: `1px solid ${selected ? color : 'rgba(0,255,100,0.15)'}`,
      borderRadius: 8,
      padding: '16px 20px',
      cursor: 'pointer',
      background: selected ? `${color}15` : 'rgba(0,20,10,0.5)',
      transition: 'all 0.2s',
      display: 'flex',
      alignItems: 'center',
      gap: 16,
      marginBottom: 12,
      boxShadow: selected ? `0 0 20px ${color}30` : 'none',
    }),
    hashBox: {
      background: 'rgba(0,255,100,0.05)',
      border: '1px solid rgba(0,255,100,0.2)',
      borderRadius: 6,
      padding: '10px 14px',
      fontSize: 9,
      letterSpacing: 1,
      wordBreak: 'break-all',
      color: '#00cc50',
      fontFamily: "'Courier New', monospace",
    },
    label: { fontSize: 10, color: '#556', letterSpacing: 2, marginBottom: 6 },
    sectionTitle: {
      fontSize: 12,
      color: '#00ff64',
      letterSpacing: 3,
      marginBottom: 16,
      borderBottom: '1px solid rgba(0,255,100,0.1)',
      paddingBottom: 8,
    },
    blockCard: (active) => ({
      border: `1px solid ${
        active ? 'rgba(0,255,100,0.5)' : 'rgba(0,255,100,0.1)'
      }`,
      borderRadius: 6,
      padding: '12px 16px',
      marginBottom: 10,
      cursor: 'pointer',
      background: active ? 'rgba(0,255,100,0.08)' : 'rgba(0,10,5,0.5)',
      transition: 'all 0.2s',
    }),
    progressBar: (pct, color) => ({
      height: 8,
      borderRadius: 4,
      background: `linear-gradient(90deg, ${color}, ${color}88)`,
      width: `${pct}%`,
      transition: 'width 1s ease',
      boxShadow: `0 0 10px ${color}60`,
    }),
    notification: (type) => ({
      position: 'fixed',
      top: 20,
      right: 20,
      zIndex: 1000,
      padding: '12px 20px',
      borderRadius: 8,
      background:
        type === 'success' ? 'rgba(0,40,20,0.95)' : 'rgba(40,0,0,0.95)',
      border: `1px solid ${type === 'success' ? '#00ff64' : '#ff4444'}`,
      color: type === 'success' ? '#00ff64' : '#ff6666',
      fontSize: 12,
      letterSpacing: 1,
      boxShadow: `0 4px 20px rgba(0,0,0,0.5)`,
      animation: 'slideIn 0.3s ease',
    }),
    tag: (color) => ({
      display: 'inline-block',
      padding: '2px 8px',
      borderRadius: 3,
      background: `${color}20`,
      border: `1px solid ${color}40`,
      color: color,
      fontSize: 9,
      letterSpacing: 2,
    }),
    miningOverlay: {
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.8)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 999,
      flexDirection: 'column',
      gap: 20,
    },
  };

  const tally = getTallies();
  const winner = candidates.reduce(
    (a, b) => (tally[a.id] > tally[b.id] ? a : b),
    candidates[0]
  );

  return (
    <div style={styles.root}>
      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }
        @keyframes slideIn { from{transform:translateX(20px);opacity:0} to{transform:translateX(0);opacity:1} }
        @keyframes mining { 0%{transform:rotate(0deg)} 100%{transform:rotate(360deg)} }
        @keyframes glow { 0%,100%{box-shadow:0 0 10px #00ff6440} 50%{box-shadow:0 0 30px #00ff6480} }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
        button:hover { opacity: 0.85 !important; }
        input:focus { box-shadow: 0 0 0 2px rgba(0,255,100,0.2); }
        ::-webkit-scrollbar { width: 4px; } 
        ::-webkit-scrollbar-track { background: #050a0e; }
        ::-webkit-scrollbar-thumb { background: #00ff6440; border-radius: 2px; }
      `}</style>

      <div style={styles.grid} />
      <div style={styles.scanline} />

      {miningAnimation && (
        <div style={styles.miningOverlay}>
          <div style={{ fontSize: 48, animation: 'mining 1s linear infinite' }}>
            ⛓️
          </div>
          <div style={{ color: '#00ff64', fontSize: 14, letterSpacing: 3 }}>
            MINING BLOCK...
          </div>
          <div style={{ color: '#556', fontSize: 10, letterSpacing: 2 }}>
            Broadcasting to distributed ledger
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <div
                key={i}
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: '#00ff64',
                  animation: `pulse 1s infinite ${i * 0.2}s`,
                }}
              />
            ))}
          </div>
        </div>
      )}

      {notification && (
        <div style={styles.notification(notification.type)}>
          {notification.msg}
        </div>
      )}

      <div style={styles.content}>
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.logo}>
            <div style={styles.logoBox}>🗳️</div>
            <div>
              <div style={styles.title}>BLOCKCHAIN EVM</div>
              <div style={styles.subtitle}>
                SMART INDIA HACKATHON 2024 · PS#1589
              </div>
            </div>
          </div>
          <div
            style={{
              display: 'flex',
              gap: 12,
              alignItems: 'center',
              flexWrap: 'wrap',
            }}
          >
            <div style={styles.chainStatus}>
              <div style={styles.dot} />
              {isChainOk ? 'CHAIN VALID' : 'CHAIN COMPROMISED'}
            </div>
            <div style={{ fontSize: 11, color: '#556' }}>
              BLOCKS:{' '}
              <span style={{ color: '#00ff64' }}>{blockchain.length}</span> |
              VOTES: <span style={{ color: '#00ff64' }}>{totalVotes}</span>
            </div>
          </div>
        </div>

        {/* Nav */}
        <div style={styles.nav}>
          {[
            { id: 'auth', label: 'VOTE' },
            { id: 'results', label: 'RESULTS' },
            { id: 'explorer', label: 'EXPLORER' },
            { id: 'admin', label: 'ADMIN' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setPage(tab.id);
                if (tab.id === 'auth') handleLogout();
              }}
              style={styles.navBtn(
                page === tab.id || (page === 'vote' && tab.id === 'auth')
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* ── AUTH / VOTE ─────────────────────────────────────────────────────── */}
        {(page === 'auth' || page === 'vote') && (
          <>
            {page === 'auth' && (
              <div style={styles.card}>
                <div style={styles.sectionTitle}>VOTER AUTHENTICATION</div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 20,
                  }}
                >
                  <div>
                    <div style={styles.label}>VOTER ID</div>
                    <input
                      style={styles.input}
                      value={voterId}
                      onChange={(e) => setVoterId(e.target.value)}
                      placeholder="e.g. VOTER001"
                      onKeyDown={(e) => e.key === 'Enter' && handleAuth()}
                    />
                    {authError && (
                      <div
                        style={{
                          color: '#ff6666',
                          fontSize: 11,
                          marginTop: 8,
                          letterSpacing: 1,
                        }}
                      >
                        {authError}
                      </div>
                    )}
                    <button
                      style={{ ...styles.btn('primary'), marginTop: 12 }}
                      onClick={handleAuth}
                    >
                      AUTHENTICATE →
                    </button>
                  </div>
                  <div>
                    <div style={styles.label}>REGISTERED VOTERS</div>
                    <div style={{ maxHeight: 160, overflowY: 'auto' }}>
                      {voters.map((v) => (
                        <div
                          key={v.id}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            padding: '6px 0',
                            borderBottom: '1px solid rgba(0,255,100,0.05)',
                            fontSize: 11,
                            color: v.voted ? '#334' : '#aaa',
                          }}
                        >
                          <span style={{ letterSpacing: 1 }}>{v.id}</span>
                          <span>
                            {v.voted ? (
                              <span style={{ color: '#00ff64' }}>✓ VOTED</span>
                            ) : (
                              <span style={{ color: '#556' }}>PENDING</span>
                            )}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {page === 'vote' && currentVoter && !voteConfirmed && (
              <div style={styles.card}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 20,
                  }}
                >
                  <div>
                    <div style={styles.sectionTitle}>CAST YOUR VOTE</div>
                    <div style={{ fontSize: 12, color: '#aaa' }}>
                      Authenticated as:{' '}
                      <span style={{ color: '#00ff64' }}>
                        {currentVoter.name}
                      </span>
                      <span style={{ color: '#556', marginLeft: 8 }}>
                        ({currentVoter.id})
                      </span>
                    </div>
                  </div>
                  <button
                    style={{
                      ...styles.btn('ghost'),
                      width: 'auto',
                      padding: '6px 14px',
                      fontSize: 10,
                    }}
                    onClick={handleLogout}
                  >
                    LOGOUT
                  </button>
                </div>

                <div>
                  {candidates.map((c) => (
                    <div
                      key={c.id}
                      style={styles.candidateCard(
                        selectedCandidate?.id === c.id,
                        c.color
                      )}
                      onClick={() => setSelectedCandidate(c)}
                    >
                      <div
                        style={{
                          width: 50,
                          height: 50,
                          borderRadius: 8,
                          background: `${c.color}20`,
                          border: `1px solid ${c.color}50`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 24,
                          flexShrink: 0,
                        }}
                      >
                        {c.symbol}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div
                          style={{
                            fontWeight: 'bold',
                            fontSize: 14,
                            color: '#e0ffe8',
                            marginBottom: 4,
                          }}
                        >
                          {c.name}
                        </div>
                        <div style={styles.tag(c.color)}>{c.party}</div>
                      </div>
                      <div
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          border: `2px solid ${
                            selectedCandidate?.id === c.id ? c.color : '#334'
                          }`,
                          background:
                            selectedCandidate?.id === c.id
                              ? c.color
                              : 'transparent',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 12,
                          flexShrink: 0,
                        }}
                      >
                        {selectedCandidate?.id === c.id && '✓'}
                      </div>
                    </div>
                  ))}
                </div>

                {selectedCandidate && (
                  <div style={{ marginTop: 16 }}>
                    <div
                      style={{
                        padding: '12px 16px',
                        background: 'rgba(255,200,0,0.05)',
                        border: '1px solid rgba(255,200,0,0.2)',
                        borderRadius: 6,
                        fontSize: 11,
                        color: '#ffcc00',
                        marginBottom: 12,
                        letterSpacing: 1,
                      }}
                    >
                      ⚠️ Once submitted, your vote is permanently recorded on
                      the blockchain and cannot be changed.
                    </div>
                    <button style={styles.btn('primary')} onClick={handleVote}>
                      SUBMIT VOTE & MINE BLOCK
                    </button>
                  </div>
                )}
              </div>
            )}

            {page === 'vote' && voteConfirmed && (
              <div style={styles.card}>
                <div style={{ textAlign: 'center', padding: '20px 0' }}>
                  <div style={{ fontSize: 60, marginBottom: 16 }}>✅</div>
                  <div
                    style={{
                      color: '#00ff64',
                      fontSize: 18,
                      fontWeight: 'bold',
                      letterSpacing: 3,
                      marginBottom: 8,
                    }}
                  >
                    VOTE RECORDED
                  </div>
                  <div
                    style={{
                      color: '#556',
                      fontSize: 11,
                      marginBottom: 24,
                      letterSpacing: 1,
                    }}
                  >
                    Your vote has been immutably stored on the blockchain
                  </div>
                  <div style={styles.label}>TRANSACTION HASH</div>
                  <div style={styles.hashBox}>{showTxHash}</div>
                  <div style={{ marginTop: 8, fontSize: 10, color: '#556' }}>
                    Save this hash to verify your vote in the blockchain
                    explorer
                  </div>
                  <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
                    <button
                      style={styles.btn('ghost')}
                      onClick={() => setPage('explorer')}
                    >
                      VIEW IN EXPLORER
                    </button>
                    <button style={styles.btn('ghost')} onClick={handleLogout}>
                      LOGOUT
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* ── RESULTS ─────────────────────────────────────────────────────────── */}
        {page === 'results' && (
          <div>
            <div style={styles.card}>
              <div style={styles.sectionTitle}>LIVE ELECTION RESULTS</div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2,1fr)',
                  gap: 12,
                  marginBottom: 20,
                }}
              >
                {[
                  { label: 'TOTAL VOTES', value: totalVotes },
                  { label: 'BLOCKS MINED', value: blockchain.length },
                  {
                    label: 'VOTER TURNOUT',
                    value: `${
                      voters.length > 0
                        ? Math.round((totalVotes / voters.length) * 100)
                        : 0
                    }%`,
                  },
                  {
                    label: 'CHAIN INTEGRITY',
                    value: isChainOk ? 'VERIFIED ✓' : 'COMPROMISED ✗',
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    style={{
                      padding: '16px',
                      background: 'rgba(0,255,100,0.03)',
                      border: '1px solid rgba(0,255,100,0.1)',
                      borderRadius: 6,
                    }}
                  >
                    <div style={styles.label}>{stat.label}</div>
                    <div
                      style={{
                        fontSize: 24,
                        color: '#00ff64',
                        fontWeight: 'bold',
                      }}
                    >
                      {stat.value}
                    </div>
                  </div>
                ))}
              </div>

              {candidates
                .sort((a, b) => tally[b.id] - tally[a.id])
                .map((c, i) => {
                  const votes = tally[c.id];
                  const pct = totalVotes > 0 ? (votes / totalVotes) * 100 : 0;
                  const isWinner = i === 0 && totalVotes > 0;
                  return (
                    <div
                      key={c.id}
                      style={{
                        marginBottom: 16,
                        padding: 16,
                        border: `1px solid ${
                          isWinner ? c.color + '60' : 'rgba(0,255,100,0.08)'
                        }`,
                        borderRadius: 8,
                        background: isWinner ? `${c.color}08` : 'transparent',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          marginBottom: 8,
                          alignItems: 'center',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            gap: 12,
                            alignItems: 'center',
                          }}
                        >
                          <span style={{ fontSize: 20 }}>{c.symbol}</span>
                          <div>
                            <div
                              style={{
                                fontSize: 13,
                                fontWeight: 'bold',
                                color: '#e0ffe8',
                              }}
                            >
                              {isWinner && '👑 '}
                              {c.name}
                            </div>
                            <div style={styles.tag(c.color)}>{c.party}</div>
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div
                            style={{
                              fontSize: 22,
                              fontWeight: 'bold',
                              color: c.color,
                            }}
                          >
                            {votes}
                          </div>
                          <div style={{ fontSize: 10, color: '#556' }}>
                            {pct.toFixed(1)}%
                          </div>
                        </div>
                      </div>
                      <div
                        style={{
                          background: 'rgba(0,255,100,0.05)',
                          borderRadius: 4,
                          height: 8,
                          overflow: 'hidden',
                        }}
                      >
                        <div style={styles.progressBar(pct, c.color)} />
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* ── EXPLORER ────────────────────────────────────────────────────────── */}
        {page === 'explorer' && (
          <div>
            <div style={styles.card}>
              <div style={styles.sectionTitle}>BLOCKCHAIN EXPLORER</div>
              <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
                <div
                  style={{
                    flex: 1,
                    maxHeight: 500,
                    overflowY: 'auto',
                  }}
                >
                  {[...blockchain].reverse().map((block) => (
                    <div
                      key={block.index}
                      style={styles.blockCard(
                        activeBlock?.index === block.index
                      )}
                      onClick={() =>
                        setActiveBlock(
                          activeBlock?.index === block.index ? null : block
                        )
                      }
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          marginBottom: 4,
                        }}
                      >
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 'bold',
                            color: '#00ff64',
                          }}
                        >
                          {block.index === 0
                            ? '◆ GENESIS'
                            : `◆ BLOCK #${block.index}`}
                        </div>
                        <div style={styles.tag('#00ff64')}>
                          {block.transactions.length} TX
                        </div>
                      </div>
                      <div
                        style={{
                          fontSize: 9,
                          color: '#445',
                          letterSpacing: 1,
                          marginBottom: 4,
                        }}
                      >
                        {new Date(block.timestamp).toLocaleString()}
                      </div>
                      <div
                        style={{
                          fontSize: 9,
                          color: '#334',
                          wordBreak: 'break-all',
                        }}
                      >
                        {block.hash.substring(0, 40)}...
                      </div>

                      {activeBlock?.index === block.index && (
                        <div
                          style={{
                            marginTop: 12,
                            paddingTop: 12,
                            borderTop: '1px solid rgba(0,255,100,0.1)',
                          }}
                        >
                          <div style={styles.label}>BLOCK HASH</div>
                          <div style={{ ...styles.hashBox, marginBottom: 8 }}>
                            {block.hash}
                          </div>
                          <div style={styles.label}>PREVIOUS HASH</div>
                          <div style={{ ...styles.hashBox, marginBottom: 8 }}>
                            {block.previousHash}
                          </div>
                          {block.transactions.length > 0 && (
                            <>
                              <div style={styles.label}>TRANSACTIONS</div>
                              {block.transactions.map((tx, i) => (
                                <div
                                  key={i}
                                  style={{
                                    padding: '10px 12px',
                                    background: 'rgba(0,255,100,0.03)',
                                    border: '1px solid rgba(0,255,100,0.1)',
                                    borderRadius: 6,
                                    marginBottom: 6,
                                  }}
                                >
                                  <div
                                    style={{
                                      fontSize: 10,
                                      color: '#00ff64',
                                      marginBottom: 4,
                                    }}
                                  >
                                    🗳️ {tx.candidateName}
                                  </div>
                                  <div style={{ fontSize: 9, color: '#556' }}>
                                    Voter: {tx.voterId} ·{' '}
                                    {new Date(
                                      tx.timestamp
                                    ).toLocaleTimeString()}
                                  </div>
                                  <div style={styles.label}>TX HASH</div>
                                  <div
                                    style={{
                                      fontSize: 8,
                                      color: '#334',
                                      wordBreak: 'break-all',
                                    }}
                                  >
                                    {tx.txHash}
                                  </div>
                                </div>
                              ))}
                            </>
                          )}
                          {block.index === 0 && (
                            <div
                              style={{
                                fontSize: 11,
                                color: '#556',
                                textAlign: 'center',
                                padding: '10px 0',
                              }}
                            >
                              Genesis block — The root of the chain
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div
                style={{
                  padding: 16,
                  background: 'rgba(0,255,100,0.03)',
                  border: '1px solid rgba(0,255,100,0.1)',
                  borderRadius: 6,
                }}
              >
                <div style={styles.sectionTitle}>
                  CHAIN INTEGRITY VERIFICATION
                </div>
                <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                  <div
                    style={{
                      fontSize: 32,
                      animation: isChainOk ? 'glow 2s infinite' : 'none',
                    }}
                  >
                    {isChainOk ? '🔒' : '🔓'}
                  </div>
                  <div>
                    <div
                      style={{
                        color: isChainOk ? '#00ff64' : '#ff4444',
                        fontWeight: 'bold',
                        marginBottom: 4,
                      }}
                    >
                      {isChainOk
                        ? 'BLOCKCHAIN INTEGRITY VERIFIED'
                        : 'CHAIN TAMPERING DETECTED'}
                    </div>
                    <div style={{ fontSize: 10, color: '#556' }}>
                      All {blockchain.length} blocks verified · Cryptographic
                      hashes valid · No tampering detected
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── ADMIN ───────────────────────────────────────────────────────────── */}
        {page === 'admin' && (
          <div style={styles.card}>
            <div style={styles.sectionTitle}>ADMIN PANEL</div>
            {!adminAuth ? (
              <div>
                <div style={styles.label}>ADMIN KEY</div>
                <input
                  style={styles.input}
                  type="password"
                  value={adminKey}
                  onChange={(e) => setAdminKey(e.target.value)}
                  placeholder="Enter admin key (hint: SIH2024)"
                  onKeyDown={(e) =>
                    e.key === 'Enter' &&
                    (adminKey === ADMIN_KEY
                      ? setAdminAuth(true)
                      : notify('Wrong key', 'error'))
                  }
                />
                <button
                  style={{ ...styles.btn('primary'), marginTop: 12 }}
                  onClick={() => {
                    if (adminKey === ADMIN_KEY) setAdminAuth(true);
                    else notify('Invalid admin key', 'error');
                  }}
                >
                  AUTHENTICATE
                </button>
              </div>
            ) : (
              <div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 16,
                    marginBottom: 20,
                  }}
                >
                  {[
                    { label: 'TOTAL VOTERS', value: voters.length },
                    { label: 'VOTES CAST', value: totalVotes },
                    {
                      label: 'REMAINING',
                      value: voters.filter((v) => !v.voted).length,
                    },
                    { label: 'BLOCKS', value: blockchain.length },
                  ].map((s) => (
                    <div
                      key={s.label}
                      style={{
                        padding: 14,
                        background: 'rgba(0,255,100,0.03)',
                        border: '1px solid rgba(0,255,100,0.1)',
                        borderRadius: 6,
                      }}
                    >
                      <div style={styles.label}>{s.label}</div>
                      <div
                        style={{
                          fontSize: 28,
                          color: '#00ff64',
                          fontWeight: 'bold',
                        }}
                      >
                        {s.value}
                      </div>
                    </div>
                  ))}
                </div>

                <div style={styles.sectionTitle}>VOTER STATUS</div>
                <div style={{ maxHeight: 300, overflowY: 'auto' }}>
                  {voters.map((v) => (
                    <div
                      key={v.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '10px 14px',
                        border: '1px solid rgba(0,255,100,0.08)',
                        borderRadius: 6,
                        marginBottom: 8,
                        background: v.voted
                          ? 'rgba(0,255,100,0.05)'
                          : 'transparent',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 12, color: '#e0ffe8' }}>
                          {v.name}
                        </div>
                        <div
                          style={{
                            fontSize: 10,
                            color: '#556',
                            letterSpacing: 1,
                          }}
                        >
                          {v.id}
                        </div>
                      </div>
                      <div
                        style={
                          v.voted
                            ? { color: '#00ff64', fontSize: 11 }
                            : { color: '#556', fontSize: 11 }
                        }
                      >
                        {v.voted ? '✅ VOTED' : '⏳ PENDING'}
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{ marginTop: 20, display: 'flex', gap: 12 }}>
                  <button
                    style={{ ...styles.btn('danger'), fontSize: 11 }}
                    onClick={() => {
                      if (
                        window.confirm(
                          'Reset all votes? This cannot be undone.'
                        )
                      ) {
                        setBlockchain([createGenesisBlock()]);
                        setVoters(REGISTERED_VOTERS);
                        setIsChainOk(true);
                        notify('Election reset successfully');
                      }
                    }}
                  >
                    🔄 RESET ELECTION
                  </button>
                  <button
                    style={{ ...styles.btn('ghost'), fontSize: 11 }}
                    onClick={() => setAdminAuth(false)}
                  >
                    LOCK ADMIN
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div
          style={{
            textAlign: 'center',
            marginTop: 32,
            paddingTop: 20,
            borderTop: '1px solid rgba(0,255,100,0.08)',
            fontSize: 9,
            color: '#334',
            letterSpacing: 2,
            lineHeight: 1.8,
          }}
        >
          BLOCKCHAIN EVM · SIH 2024 · PS#1589 · THEME: BLOCKCHAIN &
          CYBERSECURITY
          <br />
          CATEGORY: SOFTWARE · ORG: AICTE, MIC-STUDENT INNOVATION
        </div>
      </div>
    </div>
  );
}
