import { useEffect, useMemo, useState } from "react";

const LagosTime = () => {
  const fmt = useMemo(() => new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", hour: "2-digit", minute: "2-digit" }), []);
  const [now, setNow] = useState(() => fmt.format(new Date()));
  useEffect(() => {
    const id = window.setInterval(() => setNow(fmt.format(new Date())), 20_000);
    return () => clearInterval(id);
  }, [fmt]);
  return (
    <p className="g-time">
      <span>In Lagos it is</span> <b>{now}</b>
    </p>
  );
};

export default LagosTime;
