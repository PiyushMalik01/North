import type { SubjectData } from '../types';
import { topic as networkModelsPhysical } from './network-models-physical';
import { topic as dataLinkLayer } from './data-link-layer';
import { topic as mediumAccessLans } from './medium-access-lans';
import { topic as networkLayerIp } from './network-layer-ip';
import { topic as routing } from './routing';
import { topic as transportApplication } from './transport-application';

export const subject: SubjectData = {
  slug: 'cn',
  name: 'Computer Networks',
  description:
    'The core computer networks course: layered models, links and LANs, IP addressing and routing, and the transport and application protocols.',
  category: 'Computer Science',
  units: [
    {
      name: 'Links and local networks',
      description: 'The layer models, the physical layer, reliable frames on one link and shared access on a LAN.',
      topics: [networkModelsPhysical, dataLinkLayer, mediumAccessLans],
    },
    {
      name: 'Internetworking and end-to-end protocols',
      description: 'IP addressing, routing between networks, and the transport and application layers.',
      topics: [networkLayerIp, routing, transportApplication],
    },
  ],
};
