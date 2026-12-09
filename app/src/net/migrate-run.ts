/** Runs before any store module is evaluated (imported first in main.tsx). */
import { migrateLocalSaves } from './migrate';
migrateLocalSaves();
