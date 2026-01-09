import { GoogleAIFileManager } from '@google/generative-ai/server';
import { readFileSync, statSync } from 'fs';
import { basename } from 'path';
import config from '../utils/config.js';
import logger from '../utils/logger.js';

/**
 * Manages file uploads to Google File API
 */
export class FileManager {
    constructor(apiKey) {
        this.apiKey = apiKey || config.api.key;
        this.fileManager = new GoogleAIFileManager(this.apiKey);
    }

    /**
     * Upload a single file to Google File API
     */
    async uploadFile(filePath, mimeType) {
        try {
            const fileName = basename(filePath);
            const fileSize = statSync(filePath).size;

            logger.info(`📤 Uploading: ${fileName} (${(fileSize / 1024 / 1024).toFixed(2)} MB)`);

            const uploadResult = await this.fileManager.uploadFile(filePath, {
                mimeType,
                displayName: fileName,
            });

            logger.debug('Upload result', {
                uri: uploadResult.file.uri,
                state: uploadResult.file.state,
            });

            return uploadResult.file;
        } catch (error) {
            logger.error(`Failed to upload file: ${filePath}`, error);
            throw error;
        }
    }

    /**
     * Upload multiple files in parallel
     */
    async uploadBatch(files) {
        logger.info(`📤 Uploading ${files.length} files...`);

        const uploadPromises = files.map(({ path, mimeType }) =>
            this.uploadFile(path, mimeType)
        );

        const results = await Promise.all(uploadPromises);

        logger.info(`✅ Uploaded ${results.length} files`);

        return results;
    }

    /**
     * Wait for a file to be processed and become ACTIVE
     */
    async waitForFileActive(name, maxAttempts = 30) {
        logger.info(`⏳ Waiting for file to be processed: ${name}`);

        let attempts = 0;

        while (attempts < maxAttempts) {
            try {
                const file = await this.fileManager.getFile(name);

                if (file.state === 'ACTIVE') {
                    logger.info(`✅ File is ready: ${file.displayName}`);
                    return file;
                }

                if (file.state === 'FAILED') {
                    throw new Error(`File processing failed: ${file.displayName}`);
                }

                // Still processing
                logger.debug(`File state: ${file.state}, attempt ${attempts + 1}/${maxAttempts}`);

                await this.sleep(config.processing.fileCheckInterval);
                attempts++;
            } catch (error) {
                logger.error(`Error checking file status for ${name}`, error);
                throw error;
            }
        }

        throw new Error(`File processing timeout after ${maxAttempts} attempts`);
    }

    /**
     * Wait for multiple files to become active
     */
    async waitForFilesActive(fileNames) {
        logger.info(`⏳ Waiting for ${fileNames.length} files to be processed...`);

        // Use sequential or controlled parallel to avoid rate limits on getFile
        const results = [];
        for (const name of fileNames) {
            const result = await this.waitForFileActive(name);
            results.push(result);
        }

        logger.info(`✅ All ${results.length} files are ready`);

        return results;
    }

    /**
     * Delete a file from Google File API
     */
    async deleteFile(name) {
        try {
            await this.fileManager.deleteFile(name);
            logger.debug(`🗑️ Deleted: ${name}`);
        } catch (error) {
            logger.warn(`Failed to delete file: ${name}`, error);
        }
    }

    /**
     * Delete multiple files
     */
    async deleteFiles(names) {
        if (!config.processing.cleanupFiles) {
            logger.info('Cleanup disabled, skipping file deletion');
            return;
        }

        logger.info(`🗑️ Cleaning up ${names.length} files...`);

        const deletePromises = names.map(name => this.deleteFile(name));
        await Promise.allSettled(deletePromises);

        logger.info('✅ Cleanup complete');
    }

    /**
     * Rename local files based on mapping
     */
    async renameLocalFiles(mapping, imagesDir) {
        try {
            const { renameSync, existsSync } = await import('fs');
            const { join } = await import('path');

            logger.info('🔄 Renaming local images for clarity...');
            const renamedPaths = [];

            for (const [oldName, newName] of Object.entries(mapping)) {
                if (oldName === newName) continue;

                const oldPath = join(imagesDir, oldName);
                const newPath = join(imagesDir, newName);

                if (existsSync(oldPath)) {
                    // Check if new path already exists to avoid collisions
                    if (existsSync(newPath)) {
                        logger.warn(`Collision: ${newName} already exists. Skipping.`);
                        renamedPaths.push(oldPath);
                        continue;
                    }

                    renameSync(oldPath, newPath);
                    logger.debug(`Renamed: ${oldName} -> ${newName}`);
                    renamedPaths.push(newPath);
                } else {
                    logger.warn(`File not found for renaming: ${oldName}`);
                }
            }

            return renamedPaths;
        } catch (error) {
            logger.error('Failed to rename local files', error);
            return null;
        }
    }

    /**
     * Get file information
     */
    async getFileInfo(fileUri) {
        return await this.fileManager.getFile(fileUri);
    }

    /**
     * List all uploaded files
     */
    async listFiles() {
        const response = await this.fileManager.listFiles();
        return response.files;
    }

    /**
     * Helper: sleep function
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

export default FileManager;
