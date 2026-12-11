export type UnmanicTask = {
    youtube_id: string;
    task_state: 'working' | 'pending';
    percent?: string;
};
