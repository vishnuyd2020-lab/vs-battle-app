import React, { useEffect, useState, useRef } from "react";

export default function App() {
  const [items, setItems] = useState([]);
  const [pair, setPair] = useState(null);
  const [tab, setTab] = useState("battle");

  const lastPairRef = useRef(null);
  const prevDataRef = useRef([]);

  // 🏆 TOURNAMENT STATES
  const [tPlayers, setTPlayers] = useState([]);
  const [tRound, setTRound] = useState([]);
  const [tNext, setTNext] = useState([]);
  const [tIndex, setTIndex] = useState(0);
  const [tWinner, setTWinner] = useState(null);

  const API_URL =
    "https://opensheet.elk.sh/1EmIT3d4IMJkdQeWXOSg4YhpCm7X9a1AxKCqlJW2wyZo/Sheet1";

  const VOTE_URL =
    "https://script.google.com/macros/s/AKfycbyS9Rrt6KuQQ7k-U8sCZ4snspY-GrDNKQht2ZZvGKzsUamKANfXtAHuh2fja0uXkPFMzg/exec";

  useEffect(() => {
    loadItems();

    const interval = setInterval(() => {
      refreshData();
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  async function loadItems() {
    const res = await fetch(API_URL);
    const data = await res.json();

    const formatted = formatData(data);

    setItems(formatted);

    if (!pair) setPair(getRandomPair(formatted));

    prevDataRef.current = formatted;
  }

  async function refreshData() {
    const res = await fetch(API_URL);
    const data = await res.json();

    const formatted = formatData(data);

    const isSame =
      JSON.stringify(prevDataRef.current) === JSON.stringify(formatted);

    if (!isSame) {
      setItems(formatted);
      prevDataRef.current = formatted;
    }
  }

  function formatData(data) {
    return data.map((item) => ({
      id: Number(item.id),
      name: item.name,
      image: item.image,
      wins: Number(item.wins) || 0,
      matches: Number(item.matches) || 0,
      winRate: Number(item.winRate) || 0
    }));
  }

  function getRandomPair(data) {
    let a, b;

    do {
      a = data[Math.floor(Math.random() * data.length)];
      b = data[Math.floor(Math.random() * data.length)];
    } while (a.id === b.id);

    lastPairRef.current = [a, b];
    return [a, b];
  }

  async function vote(winner, loser) {
    setPair(getRandomPair(items));

    await fetch(VOTE_URL, {
      method: "POST",
      body: JSON.stringify({
        winnerId: Number(winner.id),
        loserId: Number(loser.id)
      })
    });

    refreshData();
  }

  // 🏆 TOURNAMENT LOGIC
  const shuffleArray = (array) => {
    return [...array].sort(() => Math.random() - 0.5);
  };

  const createPairs = (players) => {
    const pairs = [];
    for (let i = 0; i < players.length; i += 2) {
      pairs.push([players[i], players[i + 1]]);
    }
    return pairs;
  };

  const startTournament = () => {
    if (!items || items.length < 2) return;

    const shuffled = shuffleArray(items);
    const selected = shuffled.slice(0, 32);

    setTPlayers(selected);
    setTRound(createPairs(selected));
    setTNext([]);
    setTIndex(0);
    setTWinner(null);
  };

  const handleTournamentVote = (winner) => {
    const updatedNext = [...tNext, winner];
    setTNext(updatedNext);

    if (updatedNext.length < tRound.length) {
      setTIndex(tIndex + 1);
    } else {
      if (updatedNext.length === 1) {
        setTWinner(updatedNext[0]);
        return;
      }

      setTRound(createPairs(updatedNext));
      setTNext([]);
      setTIndex(0);
    }
  };

  if (!pair && tab === "battle") return <h2>Loading VS...</h2>;

  return (
    <div style={{ textAlign: "center", fontFamily: "Arial" }}>
      <h1>🔥 VS Battle</h1>

      {/* TABS */}
      <div style={{ marginBottom: 20 }}>
        <button onClick={() => setTab("battle")}>⚔️ Battle</button>
        <button onClick={() => setTab("winrate")}>🏆 Win %</button>
        <button onClick={() => setTab("wins")}>🥇 Wins</button>
        <button onClick={() => setTab("tournament")}>🏆 Tournament</button>
      </div>

      {/* ⚔️ BATTLE */}
      {tab === "battle" && pair && (
        <div style={{ display: "flex", justifyContent: "center", gap: 40 }}>
          <div onClick={() => vote(pair[0], pair[1])} style={{ cursor: "pointer" }}>
            <img src={pair[0]?.image} width="160" height="160" />
            <h3>{pair[0]?.name}</h3>
          </div>

          <div onClick={() => vote(pair[1], pair[0])} style={{ cursor: "pointer" }}>
            <img src={pair[1]?.image} width="160" height="160" />
            <h3>{pair[1]?.name}</h3>
          </div>
        </div>
      )}

      <p>Tap to vote</p>

      {/* 🏆 WIN RATE */}
      {tab === "winrate" && (
        <>
          <h2>🏆 Win % Leaderboard</h2>
          <div style={{ maxWidth: 400, margin: "0 auto" }}>
            {[...items]
              .sort((a, b) => b.winRate - a.winRate)
              .slice(0, 10)
              .map((item, index) => (
                <div key={item.id} style={cardStyle}>
                  <span>{index + 1}. {item.name}</span>
                  <span>{(item.winRate * 100).toFixed(1)}%</span>
                </div>
              ))}
          </div>
        </>
      )}

      {/* 🥇 WINS */}
      {tab === "wins" && (
        <>
          <h2>🥇 Total Wins Leaderboard</h2>
          <div style={{ maxWidth: 400, margin: "0 auto" }}>
            {[...items]
              .sort((a, b) => b.wins - a.wins)
              .slice(0, 10)
              .map((item, index) => (
                <div key={item.id} style={cardStyle}>
                  <span>{index + 1}. {item.name}</span>
                  <span>{item.wins}</span>
                </div>
              ))}
          </div>
        </>
      )}

      {/* 🏆 TOURNAMENT */}
      {tab === "tournament" && (
        <div>
          {!tRound.length && !tWinner && (
            <button onClick={startTournament}>Start Tournament</button>
          )}

          {tWinner && (
            <div>
              <h2>🏆 Winner</h2>
              <img src={tWinner.image} width="200" />
              <h3>{tWinner.name}</h3>
              <button onClick={startTournament}>Play Again</button>
            </div>
          )}

          {!tWinner && tRound.length > 0 && (
            <div>
              <h3>Round: {tRound.length * 2} → {tRound.length}</h3>
              <p>Match {tIndex + 1} of {tRound.length}</p>

              <div style={{ display: "flex", justifyContent: "center", gap: 40 }}>
                {tRound[tIndex]?.map((player, idx) => (
                  <div key={idx} onClick={() => handleTournamentVote(player)} style={{ cursor: "pointer" }}>
                    <img src={player.image} width="150" />
                    <p>{player.name}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 🎞️ STYLE */}
      <style>
        {`
          .card {
            transition: all 0.4s ease;
          }
        `}
      </style>
    </div>
  );
}

const cardStyle = {
  display: "flex",
  justifyContent: "space-between",
  padding: "10px",
  margin: "5px 0",
  borderRadius: "8px",
  background: "#f5f5f5",
  transition: "all 0.4s ease"
};