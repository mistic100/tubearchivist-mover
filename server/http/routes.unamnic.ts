import { getVideos } from '../es/video';
import { getUnmanicTasks } from '../unmanic/tasks';

export async function handleGetUnmanicTasks() {
    const tasks = await getUnmanicTasks();

    if (!tasks.length) {
        return Response.json([]);
    }

    const videos = await getVideos(tasks.map(({ youtube_id }) => youtube_id));
    const videosById = new Map(videos.map(v => [v.youtube_id, v]));

    const result = tasks
        .filter(({ youtube_id }) => videosById.has(youtube_id))
        .map(task => ({
            ...videosById.get(task.youtube_id),
            ...task
        }));

    return Response.json(result);
}
