import { GoogleGenerativeAI } from '@google/generative-ai';
import { writeFileSync } from 'fs';
import config from '../utils/config.js';
import logger from '../utils/logger.js';
import { buildTimelinePrompt } from '../prompts/timeline.js';

/**
 * Analyzes audio and images using Gemini to generate timeline
 */
export class GeminiAnalyzer {
    constructor(apiKey, modelName) {
        this.apiKey = apiKey || config.api.key;
        this.modelName = modelName || config.api.model;

        this.genAI = new GoogleGenerativeAI(this.apiKey);
        this.model = this.genAI.getGenerativeModel({
            model: this.modelName,
            generationConfig: config.gemini.generationConfig,
        });
    }

    /**
     * Analyze audio and images to generate timeline
     */
    async analyzeMedia(audioFile, imageFiles, scriptText = null, audioDuration = null, imageDescriptions = null) {
        try {
            logger.info('🧠 Starting Gemini analysis...');
            if (scriptText) logger.info('📝 Including script text for thematic matching');
            if (imageDescriptions) logger.info('🖼️ Including image descriptions for visual matching');

            // Build the prompt
            const prompt = this.buildPrompt(audioFile, imageFiles, scriptText, audioDuration, imageDescriptions);

            // Construct the multimodal request
            const request = this.buildRequest(prompt, audioFile, imageFiles);

            // Send to Gemini
            logger.info('📡 Sending request to Gemini...');
            const result = await this.model.generateContent(request);

            // Parse response
            const timeline = this.parseResponse(result, imageFiles);

            logger.info('✅ Timeline generated successfully', {
                segments: timeline.timeline.length,
            });

            return timeline;
        } catch (error) {
            logger.error('Failed to analyze media', error);
            throw error;
        }
    }

    /**
     * Analyze all images to generate brief descriptions for context matching
     */
    async analyzeImages(imageFiles) {
        try {
            logger.info('🔍 Analyzing image content using BLIND visual-only mode...');

            const prompt = `You are a professional visual examiner. I am providing ${imageFiles.length} images.
            
            STRICT INSTRUCTION:
            1. Describe EXACTLY what you see in each image. 
            2. For each image, list:
               - MAIN SUBJECT (e.g., "A specific robot arm", "A graph about energy")
               - VISIBLE TEXT (Quote any text/numbers you see in the image)
               - THEME (The core topic)
            
            IMPORTANT: Do not guess based on previous files. Use ONLY the visual pixels.
            
            Output format:
            1 | [Detailed Description]
            2 | [Detailed Description]
            ...and so on for all ${imageFiles.length} images.`;

            const parts = [
                { text: prompt },
                ...imageFiles.map(img => ({
                    fileData: {
                        fileUri: img.uri,
                        mimeType: img.mimeType,
                    },
                })),
            ];

            const result = await this.model.generateContent({
                contents: [{ role: 'user', parts }],
            });

            const responseText = result.response.text();
            const descriptions = {};

            const lines = responseText.split('\n');
            for (const line of lines) {
                const pipeIdx = line.indexOf('|');
                if (pipeIdx !== -1) {
                    const indexStr = line.substring(0, pipeIdx).trim();
                    const description = line.substring(pipeIdx + 1).trim();
                    const index = parseInt(indexStr);

                    if (!isNaN(index) && index >= 1 && index <= imageFiles.length) {
                        const actualFilename = imageFiles[index - 1].displayName;
                        descriptions[actualFilename] = description;
                    }
                }
            }

            logger.info(`✅ Generated objective descriptions for ${Object.keys(descriptions).length} images`);
            return descriptions;
        } catch (error) {
            logger.warn('Failed to analyze images blindly, will proceed with filenames', error);
            return null;
        }
    }

    /**
     * Suggest new descriptive filenames based on image content
     */
    async suggestFilenames(imageFiles) {
        try {
            logger.info('🧠 Performing deep visual analysis for renaming and metadata...');

            const prompt = `You are a professional visual curator. Analyze these ${imageFiles.length} images.
            
            STRICT TASK:
            For EACH image, provide:
            1. A NEW descriptive filename (English, lowercase, underscores, e.g., "ai_security_shield.jpg").
            2. A DEEP DESCRIPTION including visible text, subjects, and specific themes.
            
            STRICT RULES:
            - DO NOT TRUST existing filenames. Use only visual pixels.
            - Ensure names are UNIQUE and highly relevant.
            
            Output format:
            Original_Index | Suggested_Filename | Deep_Description
            
            Example:
            1 | global_ai_governance.jpg | Shows a golden globe with circuit lines and the text "AI Governance 2026". Theme: Sovereignty.
            2 | autonomous_factory_floor.jpg | Shows robotic arms assembling a car in a high-tech factory. Theme: Automation.`;

            const parts = [
                { text: prompt },
                ...imageFiles.map(img => ({
                    fileData: {
                        fileUri: img.uri,
                        mimeType: img.mimeType,
                    },
                })),
            ];

            const result = await this.model.generateContent({
                contents: [{ role: 'user', parts }],
            });

            const responseText = result.response.text();

            const nameMapping = {};
            const descriptions = {};
            const lines = responseText.split('\n');

            for (const line of lines) {
                const parts = line.split('|').map(p => p.trim());
                if (parts.length >= 3) {
                    const indexStr = parts[0].replace(/\*\*/g, '');
                    const index = parseInt(indexStr);
                    const suggestedName = parts[1].replace(/\*\*/g, '');
                    const description = parts.slice(2).join(' | '); // Join back if description has pipes

                    if (!isNaN(index) && index >= 1 && index <= imageFiles.length) {
                        const originalName = imageFiles[index - 1].displayName;
                        nameMapping[originalName] = suggestedName;
                        descriptions[suggestedName] = description;
                    }
                }
            }

            logger.info(`✅ Generated authoritative naming and metadata for ${Object.keys(nameMapping).length} images`);
            return { nameMapping, descriptions };
        } catch (error) {
            logger.error('Failed to perform authoritative visual analysis', error);
            return null;
        }
    }

    /**
     * Build the prompt
     */
    buildPrompt(audioFile, imageFiles, scriptText = null, audioDuration = null, imageDescriptions = null) {
        return buildTimelinePrompt(audioFile, imageFiles, scriptText, audioDuration, imageDescriptions);
    }

    /**
     * Build the multimodal request
     */
    buildRequest(prompt, audioFile, imageFiles) {
        const parts = [
            // Text prompt
            { text: prompt },

            // Audio file
            {
                fileData: {
                    fileUri: audioFile.uri,
                    mimeType: audioFile.mimeType,
                },
            },

            // Image files
            ...imageFiles.map(img => ({
                fileData: {
                    fileUri: img.uri,
                    mimeType: img.mimeType,
                },
            })),
        ];

        return {
            contents: [
                {
                    role: 'user',
                    parts,
                },
            ],
        };
    }

    /**
     * Parse Gemini response
     */
    parseResponse(result, imageFiles) {
        try {
            const responseText = result.response.text();

            logger.debug('Raw Gemini response', {
                length: responseText.length,
                preview: responseText.substring(0, 200),
            });

            // Parse Pipe-delimited format: FILENAME | DURATION | REASON
            const lines = responseText.split('\n');
            const segments = [];
            let currentStartTime = 0;
            const validFilenames = imageFiles.map(f => f.displayName);

            for (const line of lines) {
                const trimmedLine = line.trim();
                if (!trimmedLine || trimmedLine.toLowerCase().includes('filename |')) continue;

                const parts = trimmedLine.split('|').map(p => p.trim());
                if (parts.length < 2) continue;

                let filename = parts[0].replace(/\*\*/g, '');
                const duration = parseFloat(parts[1]);
                const description = parts[2] ? parts[2].trim().replace(/\*\*/g, '') : '';

                if (isNaN(duration)) continue;

                // 1. Exact Match Check
                let exactMatch = validFilenames.find(f => f === filename);
                let matchedFilename = filename;

                // 2. Fuzzy Match / Auto-Correction
                if (!exactMatch) {
                    // Try to find the best match based on inclusion or minor differences
                    const bestFuzzyMatch = validFilenames.find(f =>
                        f.includes(filename) ||
                        filename.includes(f.replace(/\.[^/.]+$/, "")) || // Check without extension
                        f.replace(/\.[^/.]+$/, "") === filename.replace(/\.[^/.]+$/, "")
                    );

                    if (bestFuzzyMatch) {
                        logger.warn(`⚠️ Auto-corrected filename: "${filename}" -> "${bestFuzzyMatch}"`);
                        matchedFilename = bestFuzzyMatch;
                        exactMatch = true;
                    } else {
                        // 3. Fallback: Levenshtein-like distance (simple version)
                        // If the AI hallucinated a slightly different word, try to find the closest one
                        const candidates = validFilenames.map(f => ({
                            name: f,
                            score: this.calculateSimilarity(filename, f)
                        })).sort((a, b) => b.score - a.score);

                        // Consider a match if similarity is above a certain threshold (e.g., 0.7 for strong similarity)
                        if (candidates.length > 0 && candidates[0].score > 0.7) {
                            logger.warn(`⚠️ Fuzzy-corrected filename: "${filename}" -> "${candidates[0].name}" (Similarity Score: ${candidates[0].score.toFixed(2)})`);
                            matchedFilename = candidates[0].name;
                            exactMatch = true;
                        }
                    }
                }

                if (exactMatch) {
                    segments.push({
                        filename: matchedFilename,
                        startTime: parseFloat(currentStartTime.toFixed(2)),
                        duration: duration,
                        description: parts[2] || '', // Korean Description
                        reasoning: parts[3] || '',   // Korean Reasoning
                        subtitle: ''
                    });
                    currentStartTime += duration;
                } else {
                    logger.warn(`❌ Skipped invalid filename from AI: "${filename}" (No reasonable match found in imageFiles)`);
                }
            }

            if (segments.length === 0) {
                // Fallback: Try JSON parsing if the model ignored instructions and sent JSON anyway
                try {
                    const jsonStartArr = responseText.indexOf('[');
                    const jsonStartObj = responseText.indexOf('{');

                    let startIdx = -1;
                    if (jsonStartArr !== -1 && (jsonStartObj === -1 || jsonStartArr < jsonStartObj)) {
                        startIdx = jsonStartArr;
                    } else {
                        startIdx = jsonStartObj;
                    }

                    if (startIdx !== -1) {
                        const lastBrace = responseText.lastIndexOf('}');
                        const lastBracket = responseText.lastIndexOf(']');
                        const endIdx = Math.max(lastBrace, lastBracket) + 1;

                        const potentialJson = responseText.substring(startIdx, endIdx);
                        const data = JSON.parse(potentialJson);

                        let rawSegments = [];
                        if (Array.isArray(data)) {
                            rawSegments = data;
                        } else if (data.timeline && Array.isArray(data.timeline)) {
                            rawSegments = data.timeline;
                        }

                        if (rawSegments.length > 0) {
                            const parsedSegments = [];
                            let cumulativeTime = 0;
                            for (const s of rawSegments) {
                                // Support "FILENAME", "filename", "DURATION_SECONDS", "duration", etc.
                                const filename = s.FILENAME || s.filename || s.FileName;
                                const durationVal = s.DURATION_SECONDS || s.duration_seconds || s.duration || s.Duration;
                                const description = s.DESCRIPTION || s.description || s.reason || s.Reason || '';
                                const duration = parseFloat(durationVal);

                                if (filename && !isNaN(duration)) {
                                    parsedSegments.push({
                                        filename: filename.trim().replace(/\*\*/g, ''),
                                        startTime: parseFloat(cumulativeTime.toFixed(2)),
                                        duration: duration,
                                        description: description,
                                        subtitle: ''
                                    });
                                    cumulativeTime += duration;
                                }
                            }
                            if (parsedSegments.length > 0) {
                                logger.info('✅ Successfully recovered timeline from JSON fallback');
                                return { timeline: parsedSegments };
                            }
                        }
                    }
                } catch (e) {
                    logger.debug('JSON fallback failed', e);
                }

                throw new Error('No valid segments found in response');
            }

            return { timeline: segments };

        } catch (error) {
            logger.error('Failed to parse Gemini response', error);
            if (result && result.response) {
                try {
                    const text = result.response.text();
                    console.error('--- FAILING RESPONSE PREVIEW ---');
                    console.error(text.substring(0, 500) + '...');
                    console.error('--------------------------------');
                } catch (e) { /* ignore */ }

                // Save to file for inspection
                try {
                    writeFileSync('video_gene_debug_response.txt', result.response.text());
                    logger.error('Saved failed response to video_gene_debug_response.txt');
                } catch (e) {
                    logger.error('Failed to save debug response file', e);
                }
            }
            throw new Error(`Response parsing failed: ${error.message}`);
        }
    }

    /**
     * Analyze with retry logic
     */
    async analyzeWithRetry(audioFile, imageFiles, scriptText = null, maxRetries = 3, audioDuration = null, imageDescriptions = null) {
        let lastError;

        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                logger.info(`Attempt ${attempt}/${maxRetries}`);
                return await this.analyzeMedia(audioFile, imageFiles, scriptText, audioDuration, imageDescriptions);
            } catch (error) {
                lastError = error;

                // Check if it's a rate limit error
                if (error.status === 429) {
                    const waitTime = Math.pow(2, attempt) * 1000; // Exponential backoff
                    logger.warn(`Rate limited. Waiting ${waitTime}ms before retry...`);
                    await this.sleep(waitTime);
                } else if (attempt < maxRetries) {
                    logger.warn(`Attempt ${attempt} failed, retrying...`);
                    await this.sleep(config.processing.retryDelay);
                }
            }
        }

        throw new Error(`Failed after ${maxRetries} attempts: ${lastError.message}`);
    }

    /**
     * Get token usage from result
     */
    getTokenUsage(result) {
        if (result.response?.usageMetadata) {
            return {
                promptTokens: result.response.usageMetadata.promptTokenCount,
                candidatesTokens: result.response.usageMetadata.candidatesTokenCount,
                totalTokens: result.response.usageMetadata.totalTokenCount,
            };
        }
        return null;
    }

    /**
     * Helper: sleep function
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Calculate bigram similarity between two strings
     */
    calculateSimilarity(str1, str2) {
        if (!str1 || !str2) return 0;
        str1 = str1.toLowerCase();
        str2 = str2.toLowerCase();

        const bigrams1 = new Set();
        for (let i = 0; i < str1.length - 1; i++) bigrams1.add(str1.substring(i, i + 2));

        const bigrams2 = new Set();
        for (let i = 0; i < str2.length - 1; i++) bigrams2.add(str2.substring(i, i + 2));

        let intersection = 0;
        for (const item of bigrams1) {
            if (bigrams2.has(item)) intersection++;
        }

        const union = bigrams1.size + bigrams2.size - intersection;
        return union === 0 ? 0 : intersection / union;
    }
}

export default GeminiAnalyzer;
