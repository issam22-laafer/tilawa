// Imported first by main.tsx: the zustand stores read localStorage as soon as their modules load,
// so the old keys (tilawa-*) must already be under their new names by then.
import { migrateLocalStorage } from "./storage";

migrateLocalStorage();
