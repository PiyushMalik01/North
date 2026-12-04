import type { SubjectData } from '../types';
import { topic as htmlDocumentStructure } from './html-document-structure';
import { topic as css } from './css';
import { topic as javascriptInTheBrowser } from './javascript-in-the-browser';
import { topic as httpClientServer } from './http-client-server';
import { topic as serverSideDataExchange } from './server-side-data-exchange';
import { topic as webSecurityBasics } from './web-security-basics';

export const subject: SubjectData = {
  slug: 'web-tech',
  name: 'Web Technologies',
  description:
    'The college web technologies course: HTML, CSS and browser JavaScript, then HTTP, server-side programming and the basics of web security.',
  category: 'Computer Science',
  units: [
    {
      name: 'Client-side foundations',
      description: 'Structure, style and behaviour in the browser: HTML, CSS and JavaScript.',
      topics: [htmlDocumentStructure, css, javascriptInTheBrowser],
    },
    {
      name: 'The web at large',
      description: 'How browsers and servers exchange data over HTTP, how servers build responses, and how to keep them safe.',
      topics: [httpClientServer, serverSideDataExchange, webSecurityBasics],
    },
  ],
};
