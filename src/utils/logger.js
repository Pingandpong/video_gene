import config from './config.js';

/**
 * Simple logger utility
 */
class Logger {
    constructor(level = 'info') {
        this.levels = {
            debug: 0,
            info: 1,
            warn: 2,
            error: 3,
        };
        this.currentLevel = this.levels[level] || this.levels.info;
    }

    /**
     * Format timestamp
     */
    getTimestamp() {
        return new Date().toISOString();
    }

    /**
     * Format log message
     */
    format(level, message, data) {
        const timestamp = this.getTimestamp();
        const emoji = {
            debug: '🔍',
            info: 'ℹ️',
            warn: '⚠️',
            error: '❌',
        }[level] || '';

        let output = `${emoji} [${timestamp}] ${level.toUpperCase()}: ${message}`;

        if (data) {
            output += '\n' + JSON.stringify(data, null, 2);
        }

        return output;
    }

    /**
     * Log debug message
     */
    debug(message, data) {
        if (this.currentLevel <= this.levels.debug) {
            console.log(this.format('debug', message, data));
        }
    }

    /**
     * Log info message
     */
    info(message, data) {
        if (this.currentLevel <= this.levels.info) {
            console.log(this.format('info', message, data));
        }
    }

    /**
     * Log warning message
     */
    warn(message, data) {
        if (this.currentLevel <= this.levels.warn) {
            console.warn(this.format('warn', message, data));
        }
    }

    /**
     * Log error message
     */
    error(message, error) {
        if (this.currentLevel <= this.levels.error) {
            const errorData = error instanceof Error ? {
                message: error.message,
                stack: error.stack,
            } : error;

            console.error(this.format('error', message, errorData));
        }
    }

    /**
     * Log with custom emoji
     */
    custom(emoji, message) {
        console.log(`${emoji} ${message}`);
    }
}

// Export singleton instance
export const logger = new Logger(config.logging.level);
export default logger;
