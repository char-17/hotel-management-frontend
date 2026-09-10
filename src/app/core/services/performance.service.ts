import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import type { Metric } from 'web-vitals';

/**
 * Tracks Core Web Vitals (LCP, CLS, FID, TTFB, INP).
 * Dev: color-coded console output for each metric.
 * Prod: placeholder for POST to analytics endpoint.
 */
@Injectable({ providedIn: 'root' })
export class PerformanceService {

  /* Report a single Web Vital metric */
  report(metric: Metric): void {
    if (environment.production) {
      /* Placeholder for production analytics — POST when an endpoint is configured */
      // fetch('/api/vitals', { method: 'POST', body: JSON.stringify(metric), headers: { 'Content-Type': 'application/json' } });
      return;
    }

    /* Dev: color-coded console output based on rating (good / needs-improvement / poor) */
    const colorMap: Record<string, string> = {
      good: '#0CCE6B',
      'needs-improvement': '#FFA400',
      poor: '#FF4E42',
    };
    const color = colorMap[metric.rating] ?? '#888';

    console.log(
      `%c[Web Vitals] ${metric.name}: ${metric.value.toFixed(2)} (${metric.rating})`,
      `color: ${color}; font-weight: bold;`,
    );
  }
}
