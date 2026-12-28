import { vi } from 'vitest';

// Hermes, which runs the app, does not have it either
vi.stubGlobal('SharedArrayBuffer', undefined);
