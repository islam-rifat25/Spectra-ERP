/**
 * ============================================================
 * Spectra ERP
 * SQLite PRAGMA Configuration
 * Version : 2.0
 * ============================================================
 */

export const DATABASE_PRAGMA = [

    /**
     * Better write performance
     */
    "PRAGMA journal_mode = WAL;",

    /**
     * Enable foreign key constraints
     */
    "PRAGMA foreign_keys = ON;",

    /**
     * Better performance
     */
    "PRAGMA synchronous = NORMAL;",

    /**
     * Store temporary tables in memory
     */
    "PRAGMA temp_store = MEMORY;",

    /**
     * Wait 5 seconds before SQLITE_BUSY
     */
    "PRAGMA busy_timeout = 5000;",

    /**
     * Cache size (~64 MB)
     */
    "PRAGMA cache_size = -64000;",

    /**
     * Memory mapped I/O (256 MB)
     */
    "PRAGMA mmap_size = 268435456;",

    /**
     * Automatic optimization
     */
    "PRAGMA optimize;"

] as const;

export default DATABASE_PRAGMA;