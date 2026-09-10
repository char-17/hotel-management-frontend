import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

bootstrapApplication(AppComponent, appConfig)
  .then(async appRef => {
    /* Register Core Web Vitals monitoring after app bootstrap */
    const { PerformanceService } = await import('./app/core/services/performance.service');
    const performanceService = appRef.injector.get(PerformanceService);
    /* web-vitals v6: onFID removed (FID deprecated in favor of INP) */
    const { onCLS, onLCP, onTTFB, onINP } = await import('web-vitals');
    const report = (metric: import('web-vitals').Metric) => performanceService.report(metric);
    onCLS(report);
    onLCP(report);
    onTTFB(report);
    onINP(report);
  })
  .catch((err) => console.error(err));
