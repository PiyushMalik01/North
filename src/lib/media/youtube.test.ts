import { describe, it, expect } from 'vitest';
import { youtubeVideoId, youtubeEmbedUrl } from './youtube';

describe('youtubeVideoId', () => {
  it('reads the id from every shape we actually store', () => {
    const id = 'IDDmrzzB14M';
    expect(youtubeVideoId(`https://www.youtube.com/watch?v=${id}`)).toBe(id);
    expect(youtubeVideoId(`https://youtube.com/watch?v=${id}&t=42`)).toBe(id);
    expect(youtubeVideoId(`https://youtu.be/${id}`)).toBe(id);
    expect(youtubeVideoId(`https://www.youtube.com/embed/${id}`)).toBe(id);
    expect(youtubeVideoId(`https://www.youtube.com/shorts/${id}`)).toBe(id);
  });

  it('refuses anything that is not one embeddable video', () => {
    for (const url of [
      'https://www.youtube.com/@cs50',
      'https://www.youtube.com/playlist?list=PLabc',
      'https://cs50.harvard.edu/x/',
      'https://vimeo.com/12345',
      'javascript:alert(1)',
      'not a url',
      '',
      null,
      undefined,
    ]) {
      expect(youtubeVideoId(url)).toBeNull();
    }
  });

  it('rejects an id that is the wrong length', () => {
    expect(youtubeVideoId('https://youtu.be/tooshort')).toBeNull();
  });
});

describe('youtubeEmbedUrl', () => {
  it('uses the no-cookie host', () => {
    expect(youtubeEmbedUrl('IDDmrzzB14M')).toContain('youtube-nocookie.com/embed/IDDmrzzB14M');
  });
});
