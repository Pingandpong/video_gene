import { existsSync } from 'fs';
import { join } from 'path';
import logger from './logger.js';

/**
 * Validate timeline JSON structure and content
 */
export class TimelineValidator {
    /**
     * Validate complete timeline
     */
    static validate(timeline, imageFiles, audioDuration, assetsPath) {
        if (!timeline || !timeline.timeline || !Array.isArray(timeline.timeline)) {
            throw new Error('Invalid timeline structure: missing "timeline" array');
        }

        const segments = timeline.timeline;

        if (segments.length === 0) {
            throw new Error('Timeline is empty');
        }

        // Validate each segment
        this.validateSegments(segments);

        // Validate file references
        this.validateFileReferences(segments, imageFiles, assetsPath);

        // Validate timing
        this.validateTiming(segments, audioDuration);

        logger.info('✅ Timeline validation passed', {
            segments: segments.length,
            totalDuration: segments.reduce((sum, s) => sum + s.duration, 0),
        });

        return true;
    }

    /**
     * Validate individual segments
     */
    static validateSegments(segments) {
        segments.forEach((segment, index) => {
            // Check required fields
            if (!segment.filename) {
                throw new Error(`Segment ${index}: missing "filename"`);
            }

            if (segment.startTime === undefined || segment.startTime === null) {
                throw new Error(`Segment ${index}: missing "startTime"`);
            }

            if (!segment.duration || segment.duration <= 0) {
                throw new Error(`Segment ${index}: invalid "duration" (${segment.duration})`);
            }

            // Check types
            if (typeof segment.filename !== 'string') {
                throw new Error(`Segment ${index}: "filename" must be a string`);
            }

            if (typeof segment.startTime !== 'number') {
                throw new Error(`Segment ${index}: "startTime" must be a number`);
            }

            if (typeof segment.duration !== 'number') {
                throw new Error(`Segment ${index}: "duration" must be a number`);
            }

            // Check values
            if (segment.startTime < 0) {
                throw new Error(`Segment ${index}: "startTime" cannot be negative`);
            }
        });
    }

    /**
     * Validate file references
     */
    static validateFileReferences(segments, imageFiles, imagesDir) {
        const imageNames = new Set(imageFiles.map(f => f.displayName || f.name));

        segments.forEach((segment, index) => {
            if (!imageNames.has(segment.filename)) {
                throw new Error(
                    `Segment ${index}: Image "${segment.filename}" not found in uploaded files`
                );
            }

            // Also check if file exists locally
            const filePath = join(imagesDir, segment.filename);
            if (!existsSync(filePath)) {
                logger.warn(`Segment ${index}: Local file not found: ${filePath}`);
            }
        });
    }

    /**
     * Validate timing (sequence and duration)
     */
    static validateTiming(segments, audioDuration) {
        // Check sequence
        for (let i = 0; i < segments.length; i++) {
            const segment = segments[i];

            if (i > 0) {
                const prevSegment = segments[i - 1];
                const expectedStart = prevSegment.startTime + prevSegment.duration;

                // Fix gaps/overlaps automatically
                segment.startTime = parseFloat(expectedStart.toFixed(2));
            } else {
                segment.startTime = 0;
            }
        }

        // Force total duration to match audio duration
        if (audioDuration && audioDuration > 0) {
            const totalDuration = segments.reduce((sum, s) => sum + s.duration, 0);
            const diff = audioDuration - totalDuration;

            if (Math.abs(diff) > 0.1) {
                if (Math.abs(diff) > 5.0) {
                    // Significant difference: Distribute across all segments
                    logger.warn(`Significant time difference (${diff.toFixed(2)}s). Distributing across all ${segments.length} segments.`);
                    const adjustment = diff / segments.length;
                    segments.forEach(s => {
                        s.duration += adjustment;
                    });
                } else {
                    // Small difference: Just adjust the last segment
                    const lastSegment = segments[segments.length - 1];
                    lastSegment.duration += diff;
                }
            }
        }

        // Final sanity check: round all durations and startTimes to 2 decimals
        let currentPos = 0;
        segments.forEach(s => {
            s.duration = parseFloat(s.duration.toFixed(2));
            s.startTime = parseFloat(currentPos.toFixed(2));
            currentPos += s.duration;
        });
    }

    /**
     * Validate file exists
     */
    static validateFileExists(filePath) {
        if (!existsSync(filePath)) {
            throw new Error(`File not found: ${filePath}`);
        }
        return true;
    }

    /**
     * Validate audio file
     */
    static validateAudioFile(filePath) {
        this.validateFileExists(filePath);

        const validExtensions = ['.mp3', '.wav', '.flac', '.aac', '.m4a'];
        const ext = filePath.toLowerCase().slice(filePath.lastIndexOf('.'));

        if (!validExtensions.includes(ext)) {
            throw new Error(
                `Invalid audio format: ${ext}. Supported: ${validExtensions.join(', ')}`
            );
        }

        return true;
    }

    /**
     * Validate image file
     */
    static validateImageFile(filePath) {
        this.validateFileExists(filePath);

        const validExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
        const ext = filePath.toLowerCase().slice(filePath.lastIndexOf('.'));

        if (!validExtensions.includes(ext)) {
            throw new Error(
                `Invalid image format: ${ext}. Supported: ${validExtensions.join(', ')}`
            );
        }

        return true;
    }
}

export default TimelineValidator;
