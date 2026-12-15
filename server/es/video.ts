import { ChannelDoc } from 'types/ChannelDoc';
import { ChannelNameMismatchDoc } from 'types/ChannelNameMismatchDoc';
import { VideoDoc } from 'types/VideoDoc';
import { getAllChannels } from './channel';
import { create, get, mget, search, update, updateByQuery } from './client';

export const VIDEO_INDEX = "ta_video";

export async function getVideo(id: string): Promise<VideoDoc | null> {
    return get<VideoDoc>(VIDEO_INDEX, id);
}

export async function getVideos(ids: string[]): Promise<VideoDoc[]> {
    return mget<VideoDoc>(VIDEO_INDEX, ids);
}

export async function listChannelVideoIds(channelId: string): Promise<string[]> {
    const hits = await search<{ youtube_id: string }>(VIDEO_INDEX, {
        query: { term: { "channel.channel_id": channelId } },
        _source: ["youtube_id"],
        size: 10000,
    });
    return hits.map((h) => h.youtube_id);
}

export async function searchVideos(q: string, size: number): Promise<VideoDoc[]> {
    const hits = await search<VideoDoc>(VIDEO_INDEX, {
        query: {
            multi_match: {
                query: q,
                fields: ["youtube_id", "title"],
                fuzziness: "AUTO",
            },
        },
        size,
    });
    return hits.map((video) => ({
        ...video,
        // local routes
        vid_thumb_url: `/cache/videos/${video.youtube_id[0].toLowerCase()}/${video.youtube_id}.jpg`,
        media_url: `/media/${video.media_url}`,
    }));
}

export async function updateVideo(
    id: string,
    partial: Partial<VideoDoc>,
): Promise<void> {
    await update(VIDEO_INDEX, id, partial);
}

export async function createVideo(
    id: string,
    video: VideoDoc,
): Promise<void> {
    await create(VIDEO_INDEX, id, video as any);
}

/**
 * Update channel details on every video belonging to a channel.
 * Returns the number of videos updated.
 */
export async function updateChannelOnVideos(
    channelId: string,
    channel: Partial<ChannelDoc>
): Promise<number> {
    const source = [
        "ctx._source.channel.channel_name = params.name;",
        "ctx._source.channel.channel_description = params.description;"
    ];
    const params: any = {
        name: channel.channel_name,
        description: channel.channel_description,
    };

    if (channel.channel_thumb_url !== undefined) {
        params.thumbUrl = channel.channel_thumb_url;
        source.push("ctx._source.channel.channel_thumb_url = params.thumbUrl;");
    }

    return updateByQuery(VIDEO_INDEX, {
        query: { term: { "channel.channel_id": channelId } },
        script: {
            source: source.join(' '),
            lang: "painless",
            params,
        },
    });
}

/**
 * Lists all videos where the media_url does not match the channel_id
 */
export async function listMediaUrlMismatch(): Promise<VideoDoc[]> {
    return search<VideoDoc>(VIDEO_INDEX, {
        "query": {
            "bool": {
                "filter": {
                    "script": {
                        "script": {
                            "source": "!doc['media_url'].value.startsWith(doc['channel.channel_id'].value)",
                            "lang": "painless"
                        }
                    }
                }
            }
        },
        size: 10000,
    });
}

/**
 * Lists all videos where the channel_name does not match with the ta_channel index
 */
export async function listChannelNameMismatch(): Promise<ChannelNameMismatchDoc[]> {
    const results: ChannelNameMismatchDoc[] = [];

    for (const channel of await getAllChannels()) {
        const hits = await search<VideoDoc>(VIDEO_INDEX, {
            "query": {
                "bool": {
                    "must": {
                        "term": {
                            "channel.channel_id": channel.channel_id
                        }
                    },
                    "must_not": {
                        "match_phrase": {
                            "channel.channel_name": channel.channel_name
                        }
                    }
                }
            },
            size: 10000,
        });

        results.push(...hits.map(hit => ({
            ...hit,
            actual_channel_name: channel.channel_name
        })));
    }

    return results;
}
