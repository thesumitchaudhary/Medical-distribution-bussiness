import {
  Chart as ChartJS,
  CategoryScale,
  Filler,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  type ChartData,
  type ChartOptions,
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  Filler,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
);

const data: ChartData<"line"> = {
  labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
  datasets: [
    {
      label: "Revenue",
      data: [108000, 132500, 119800, 164200, 151600, 188400],
      borderColor: "#10b981",
      backgroundColor: "rgba(16, 185, 129, 0.14)",
      borderWidth: 3,
      fill: true,
      pointBackgroundColor: "#10b981",
      pointBorderColor: "#ffffff",
      pointBorderWidth: 2,
      pointHoverRadius: 6,
      pointRadius: 4,
      tension: 0.38,
    },
  ],
};

const options: ChartOptions<"line"> = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: {
    intersect: false,
    mode: "index",
  },
  plugins: {
    tooltip: {
      backgroundColor: "#111827",
      borderColor: "rgba(255, 255, 255, 0.08)",
      borderWidth: 1,
      displayColors: false,
      padding: 12,
      callbacks: {
        label: (context) =>
          new Intl.NumberFormat("en-IN", {
            maximumFractionDigits: 0,
            style: "currency",
            currency: "INR",
          }).format(Number(context.parsed.y)),
      },
    },
  },
  scales: {
    x: {
      border: {
        display: false,
      },
      grid: {
        display: false,
      },
      ticks: {
        color: "#64748b",
      },
    },
    y: {
      beginAtZero: true,
      border: {
        display: false,
      },
      grid: {
        color: "rgba(148, 163, 184, 0.18)",
      },
      ticks: {
        color: "#64748b",
        callback: (value) => `INR ${Number(value) / 1000}k`,
      },
    },
  },
};

export default function Chart() {
  return (
    <div className="h-full min-h-[280px] w-full">
      <Line data={data} options={options} />
    </div>
  );
}
