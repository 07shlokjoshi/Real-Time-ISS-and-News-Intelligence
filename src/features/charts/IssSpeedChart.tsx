import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
} from 'chart.js'
import { Line } from 'react-chartjs-2'
import { Card } from '../../components/ui'
import { useDashboard } from '../../state/dashboard'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
)

export function IssSpeedChart() {
  const { issSpeedHistory } = useDashboard()

  const labels = issSpeedHistory.map((p) =>
    new Date(p.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
  )
  const dataPoints = issSpeedHistory.map((p) => Number(p.speedKmh.toFixed(2)))

  const data = {
    labels,
    datasets: [
      {
        label: 'ISS Speed (km/h)',
        data: dataPoints,
        borderColor: 'rgba(239, 68, 68, 0.9)',
        backgroundColor: 'rgba(239, 68, 68, 0.2)',
        tension: 0.35,
        pointRadius: 2,
      },
    ],
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: true },
      tooltip: { enabled: true },
    },
    scales: {
      y: {
        ticks: { callback: (v: string | number) => `${v}` },
        title: { display: true, text: 'km/h' },
      },
      x: {
        title: { display: false, text: 'Time' },
      },
    },
  } as const

  return (
    <Card title="ISS Speed Trend">
      <div className="h-[320px]">
        {issSpeedHistory.length ? (
          <Line data={data} options={options} />
        ) : (
          <div className="text-sm text-zinc-600 dark:text-zinc-300">
            Waiting for speed samples…
          </div>
        )}
      </div>
    </Card>
  )
}

