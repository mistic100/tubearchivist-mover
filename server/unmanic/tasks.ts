import { UnmanicTask } from 'types/UnmanicTask';
import { config } from '../config';
import { VIDEO_ID_REG } from '../constants';
import { unmanicFetch } from './client';

const VIDEO_FILE_REG = new RegExp(`^(${VIDEO_ID_REG}).mp4$`);

export async function getUnmanicTasks(): Promise<UnmanicTask[]> {
    if (!config.unmanicUrl) {
        return [];
    }

    try {
        const tasks: UnmanicTask[] = [];

        const working = await unmanicFetch<{
            workers_status: Array<{
                current_file: string;
                subprocess?: {
                    percent?: string;
                };
            }>;
        }>('workers/status', 'GET');

        working.workers_status.forEach(item => {
            const filename = item.current_file.split('/').pop()!;
            const matches = filename.match(VIDEO_FILE_REG);
            if (matches) {
                tasks.push({
                    youtube_id: matches[1],
                    task_state: 'working',
                    percent: item.subprocess?.percent,
                });
            }
        });

        const pending = await unmanicFetch<{
            results: Array<{
                abspath: string;
            }>;
        }>('pending/tasks', 'POST', {
            "start": 0,
            "length": 100,
            "status": "all",
            "order_by": "priority",
            "order_direction": "desc"
        });

        pending.results.forEach(item => {
            const filename = item.abspath.split('/').pop()!;
            const matches = filename.match(VIDEO_FILE_REG);
            if (matches) {
                tasks.push({
                    youtube_id: matches[1],
                    task_state: 'pending',
                });
            }
        });

        return tasks;

    } catch (e) {
        console.error('Failed to fetch Unmanic tasks', e);
        return [];
    }
}
