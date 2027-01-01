import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { ConfigService } from '@core/services/config/config.service';

// Missing in jsdom
globalThis.ResizeObserver ??= class {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
};

// Shared by every spec, see "providersFile" in angular.json
export default [
  provideRouter([]),
  provideHttpClient(),
  provideHttpClientTesting(),
  {
    // Normally filled by the app initializer
    provide: ConfigService,
    useFactory: () => {
      const config = new ConfigService();
      config.getApiUrl = () => 'http://api.test';
      return config;
    }
  }
];
