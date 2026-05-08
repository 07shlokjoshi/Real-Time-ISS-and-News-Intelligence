import {
  ArcElement,
  Chart as ChartJS,
  Legend,
  Tooltip,
  type ChartEvent,
  type ActiveElement,
} from 'chart.js'
import { Doughnut } from 'react-chartjs-2'
import { Card, Button } from '../../components/ui'
import { useDashboard } from '../../state/dashboard'

ChartJS.register(ArcElement, Tooltip, Legend)

export function NewsDistributionChart() {
  const { news, setNews } = useDashboard()

  const categories = Array.from(
    new Set(news.articles.map((a) => a.category)),
  ).sort()

  const counts = categories.map(
    (c) => news.articles.filter((a) => a.category === c).length,
  )

  const data = {
    labels: categories,
    datasets: [
      {
        label: 'Articles',
        data: counts,
        backgroundColor: [
          'rgba(99, 102, 241, 0.7)',
          'rgba(16, 185, 129, 0.7)',
          'rgba(245, 158, 11, 0.7)',
          'rgba(239, 68, 68, 0.7)',
        ],
        borderColor: [
          'rgba(99, 102, 241, 1)',
          'rgba(16, 185, 129, 1)',
          'rgba(245, 158, 11, 1)',
          'rgba(239, 68, 68, 1)',
        ],
        borderWidth: 1,
      },
    ],
  }

  const onClick = (_e: ChartEvent, elements: ActiveElement[]) => {
    const el = elements?.[0]
    if (!el) return
    const idx = el.index
    const cat = categories[idx]
    if (!cat) return
    setNews((p) => ({ ...p, categoryFilter: cat }))
  }

  return (
    <Card
      title="News Distribution"
      right={
        news.categoryFilter ? (
          <Button
            variant="secondary"
            onClick={() => setNews((p) => ({ ...p, categoryFilter: null }))}
          >
            Clear
          </Button>
        ) : null
      }
    >
      <div className="text-sm text-zinc-600 dark:text-zinc-300">
        Click a slice to filter articles by category.
      </div>
      <div className="mt-3 h-[260px]">
        {news.articles.length ? (
          <Doughnut
            data={data}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              onClick,
              plugins: {
                legend: { position: 'bottom' },
              },
            }}
          />
        ) : (
          <div className="text-sm text-zinc-600 dark:text-zinc-300">
            Waiting for news…
          </div>
        )}
      </div>
    </Card>
  )
}

