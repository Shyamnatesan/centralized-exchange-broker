import { useEffect, useState } from "react";

interface Order {
  order_id: number;
  side: "buy" | "sell";
  price: number;
  quantity: number;
}

interface Props {
  symbol: string;
  socket: WebSocket | null;
}

export default function OrderBook({ symbol, socket }: Props) {
  const [bids, setBids] = useState<Order[]>([]);
  const [asks, setAsks] = useState<Order[]>([]);

  useEffect(() => {
    // clear orderbook when switching symbols
    setBids([]);
    setAsks([]);

    if (!socket) return;

    const handleMessage = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data);

        if (data.AddOrder) {
          const order: Order = {
            order_id: data.AddOrder.order_id,
            side: data.AddOrder.side.toLowerCase(),
            price: data.AddOrder.price,
            quantity: data.AddOrder.quantity,
          };

          if (order.side === "buy") {
            setBids(
              (prev) => [...prev, order].sort((a, b) => b.price - a.price) // highest bid first
            );
          } else {
            setAsks(
              (prev) => [...prev, order].sort((a, b) => a.price - b.price) // lowest ask first
            );
          }
        }

        if (data.UpdateOrder) {
          const { order_id, remaining_quantity } = data.UpdateOrder;
          setBids((prev) =>
            prev.map((o) =>
              o.order_id === order_id
                ? { ...o, quantity: remaining_quantity }
                : o
            )
          );
          setAsks((prev) =>
            prev.map((o) =>
              o.order_id === order_id
                ? { ...o, quantity: remaining_quantity }
                : o
            )
          );
        }

        if (data.RemoveOrder) {
          const { order_id } = data.RemoveOrder;
          setBids((prev) => prev.filter((o) => o.order_id !== order_id));
          setAsks((prev) => prev.filter((o) => o.order_id !== order_id));
        }
      } catch (err) {
        console.error("Error parsing event:", err);
      }
    };

    socket.addEventListener("message", handleMessage);
    return () => {
      socket.removeEventListener("message", handleMessage);
    };
  }, [symbol, socket]);

  return (
    <div className="bg-white shadow-lg rounded-2xl p-6 h-full">
      <h2 className="text-2xl font-bold mb-4">
        Order Book - <span className="text-blue-600">{symbol}</span>
      </h2>

      <div className="grid grid-cols-2 gap-6">
        {/* Bids */}
        <div>
          <h3 className="text-green-600 font-semibold mb-2">Bids</h3>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b">
                <th className="py-1">Price</th>
                <th className="py-1">Qty</th>
              </tr>
            </thead>
            <tbody>
              {bids.map((bid) => (
                <tr key={bid.order_id} className="border-b last:border-none">
                  <td className="py-1 text-green-600">{bid.price}</td>
                  <td className="py-1">{bid.quantity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Asks */}
        <div>
          <h3 className="text-red-600 font-semibold mb-2">Asks</h3>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b">
                <th className="py-1">Price</th>
                <th className="py-1">Qty</th>
              </tr>
            </thead>
            <tbody>
              {asks.map((ask) => (
                <tr key={ask.order_id} className="border-b last:border-none">
                  <td className="py-1 text-red-600">{ask.price}</td>
                  <td className="py-1">{ask.quantity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
