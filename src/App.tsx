import { useState, useRef } from "react";
import "./App.css";
import OrderBook from "./Orderbook";

interface User {
  email: string;
  current_balance: number;
  stocks: Record<string, number>;
}

function App() {
  const [email, setEmail] = useState("");
  const [loggedIn, setLoggedIn] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null);

  const ws = useRef<WebSocket | null>(null);
  const pendingMessages = useRef<string[]>([]);

  const symbols = [
    "AAPL",
    "MSFT",
    "TSLA",
    "GOOGL",
    "META",
    "INTC",
    "JPM",
    "AMZN",
  ];

  const handleLogin = async () => {
    if (!email.trim()) return;

    try {
      const res = await fetch("http://localhost:8080/user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      if (!res.ok) throw new Error("Failed to create user");

      const data: User = await res.json();
      setUser(data);
      setLoggedIn(true);

      // Initialize WebSocket after login
      const socket = new WebSocket("ws://localhost:8080/ws");
      ws.current = socket;

      socket.onopen = () => {
        console.log("WebSocket connected");
        pendingMessages.current.forEach((msg) => socket.send(msg));
        pendingMessages.current.length = 0;
      };

      socket.onclose = () => console.log("WebSocket disconnected");
      socket.onerror = (err) => console.error("WebSocket error:", err);
    } catch (err) {
      console.error("Login error:", err);
    }
  };

  const sendMessage = (msg: string) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(msg);
    } else {
      pendingMessages.current.push(msg);
    }
  };

  const handleSymbolClick = (symbol: string) => {
    setSelectedSymbol(symbol);
    // sendMessage(JSON.stringify({ Subscribe: symbol })); // if backend expects JSON
    sendMessage(symbol); // if backend only expects raw symbol
  };

  return (
    <div className="h-screen w-screen flex items-center justify-center bg-gray-100">
      {!loggedIn ? (
        <div className="bg-white shadow-lg rounded-2xl p-8 w-96">
          <h2 className="text-2xl font-bold mb-4 text-center">Login</h2>
          <input
            type="email"
            placeholder="Enter email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border rounded-lg px-3 py-2 mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={handleLogin}
            className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition"
          >
            Login
          </button>
        </div>
      ) : (
        <div className="flex flex-col h-full w-full">
          {/* Navbar */}
          <div className="flex justify-between items-center bg-gray-900 text-white px-6 py-3 shadow">
            <h1 className="text-xl font-bold">Toy Exchange</h1>
            {user && (
              <div className="flex gap-6">
                <span>{user.email}</span>
                <span>Balance: ${user.current_balance}</span>
              </div>
            )}
          </div>

          {/* Main Area */}
          <div className="flex flex-1">
            {/* Sidebar */}
            <div className="w-64 bg-gray-800 text-white flex flex-col">
              <h2 className="text-xl font-bold p-4 border-b border-gray-700">
                Symbols
              </h2>
              <div className="flex-1 overflow-y-auto">
                {symbols.map((sym) => (
                  <button
                    key={sym}
                    onClick={() => handleSymbolClick(sym)}
                    className={`w-full text-left px-4 py-2 hover:bg-gray-700 ${
                      selectedSymbol === sym ? "bg-gray-700" : ""
                    }`}
                  >
                    {sym}
                  </button>
                ))}
              </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 p-6">
              {!selectedSymbol ? (
                <div className="h-full flex items-center justify-center text-gray-500 text-lg">
                  Click on a symbol to view the orderbook.
                </div>
              ) : (
                <OrderBook symbol={selectedSymbol} socket={ws.current} />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
