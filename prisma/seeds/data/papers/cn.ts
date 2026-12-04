import type { SeedPaper } from './types';

export const paper: SeedPaper = {
  slug: 'cn-practice-1',
  subject: 'cn',
  title: 'North practice paper: Computer Networks',
  minutes: 60,
  questions: [
    {
      kind: 'CHOICE',
      topic: 'network-models-physical',
      prompt:
        'A noiseless channel has a bandwidth of 3 kHz and the signal can take 16 distinct levels. By the Nyquist formula, what is the maximum data rate?',
      options: ['24 kbps', '12 kbps', '48 kbps', '96 kbps'],
      answer: 0,
      explanation: 'Nyquist gives 2 * B * log2(L) = 2 * 3000 * 4 = 24000 bps.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'network-models-physical',
      prompt:
        'A 1500-byte packet crosses one 10 Mbps link that is 1800 km long. Signals travel at 2 * 10^8 m/s and there is no queueing. How long does it take from the first bit leaving the sender until the last bit arrives at the receiver?',
      options: ['1.2 ms', '20.4 ms', '10.2 ms', '9.0 ms'],
      answer: 2,
      explanation: 'Transmission time is 12000 bits / 10 Mbps = 1.2 ms and propagation is 1.8 * 10^6 m / 2 * 10^8 m/s = 9 ms, so the total is 10.2 ms.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'data-link-layer',
      prompt:
        'The data bits 110101 are sent with CRC using the generator polynomial x^3 + x + 1, which is the bit pattern 1011. Which 3 check bits are appended?',
      options: ['011', '101', '110', '111'],
      answer: 3,
      explanation: 'Dividing 110101000 by 1011 with modulo-2 arithmetic leaves the remainder 111, so the frame sent is 110101111.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'data-link-layer',
      prompt:
        'A sender transmits a frame in 2 ms and the one-way propagation delay is 9 ms. Acknowledgements are tiny, so their transmission time and any processing time are ignored. What is the smallest window, in frames, that lets the sender transmit without ever pausing?',
      options: ['19', '10', '20', '11'],
      answer: 1,
      explanation: 'The window must cover one frame time plus the round trip: 1 + 2 * 9 / 2 = 10 frames.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'medium-access-lans',
      prompt:
        'A CSMA/CD LAN runs at 10 Mbps and its two farthest stations are 1000 m apart. Signals travel at 2 * 10^8 m/s and repeater delays are ignored. What is the minimum frame length, in bits, that lets a sender detect every collision?',
      options: ['200 bits', '100 bits', '50 bits', '1000 bits'],
      answer: 1,
      explanation: 'The one-way delay is 1000 / (2 * 10^8) = 5 microseconds. The frame must last at least 2 * 5 = 10 microseconds, which is 10 * 10^-6 * 10 * 10^6 = 100 bits.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'medium-access-lans',
      prompt:
        'In a pure ALOHA system the offered load is G = 0.5 frames per frame time. Using S = G * e^(-2G), what is the throughput S, to three decimal places?',
      options: ['0.303', '0.500', '0.092', '0.184'],
      answer: 3,
      explanation: 'S = 0.5 * e^(-1) = 0.5 * 0.3679, which is about 0.184. The value 0.303 would be slotted ALOHA at the same load.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'network-layer-ip',
      prompt: 'A host has the address 172.20.37.200/20. What is the network address of its subnet?',
      options: ['172.20.32.0', '172.20.37.0', '172.20.36.0', '172.20.0.0'],
      answer: 0,
      explanation: 'The /20 mask is 255.255.240.0. In the third octet, 37 AND 240 = 32, so the network address is 172.20.32.0.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'network-layer-ip',
      prompt:
        'An IPv4 datagram of 4000 bytes in total, including a 20-byte header, must cross a link with an MTU of 1500 bytes. Each fragment carries as much data as possible in a multiple of 8 bytes. What is the fragment offset field of the third fragment?',
      options: ['185', '2960', '370', '1480'],
      answer: 2,
      explanation: 'Each fragment carries 1480 data bytes, which is a multiple of 8. The third fragment starts at byte 2960, and the offset field counts 8-byte units, so 2960 / 8 = 370.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'routing',
      prompt:
        'Router A is linked to B at cost 2 and to C at cost 5. B advertises the costs D = 7 and E = 3, and C advertises D = 1 and E = 6. After applying the distance-vector update, what does A hold for D and E?',
      options: [
        'D: 9 via B, E: 5 via B',
        'D: 6 via C, E: 11 via C',
        'D: 6 via C, E: 5 via B',
        'D: 7 via B, E: 3 via B',
      ],
      answer: 2,
      explanation: 'For D, A compares 2 + 7 = 9 with 5 + 1 = 6 and picks C. For E it compares 2 + 3 = 5 with 5 + 6 = 11 and picks B.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'routing',
      prompt:
        'Router U runs Dijkstra on this link-state graph: U-V = 4, U-X = 1, V-X = 3, V-W = 3, X-Y = 1, W-Y = 1, W-Z = 5 and Y-Z = 5. In which order are the routers added to the settled set?',
      options: ['U, X, V, Y, W, Z', 'U, X, Y, W, V, Z', 'U, V, X, Y, W, Z', 'U, X, Y, V, W, Z'],
      answer: 1,
      explanation: 'The settled distances are U 0, X 1, Y 2, W 3, V 4 and Z 7, and the routers are settled in that order.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'transport-application',
      prompt:
        'A TCP connection has ssthresh = 16 MSS. The congestion window is 1 MSS during the first RTT and doubles every RTT in slow start until it reaches ssthresh, after which it grows by 1 MSS per RTT. No loss occurs. What is the window, in MSS, during the 7th RTT?',
      options: ['17', '64', '32', '18'],
      answer: 3,
      explanation: 'The window is 1, 2, 4, 8 and 16 in RTTs 1 to 5, then 17 in RTT 6 and 18 in RTT 7.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'transport-application',
      prompt:
        'A web page is one HTML file plus 4 images, all on one server, with a round-trip time of 50 ms. Transmission times and DNS are ignored. The browser uses one persistent HTTP connection, sends one request at a time and does not pipeline. How long until the page is fully loaded?',
      options: ['300 ms', '500 ms', '250 ms', '200 ms'],
      answer: 0,
      explanation: 'One RTT sets up the TCP connection and each of the 5 requests then takes one RTT, so 6 * 50 = 300 ms.',
      marks: 1,
    },
    {
      kind: 'WRITTEN',
      topic: 'network-layer-ip',
      prompt:
        'The block 192.168.50.0/24 must be divided among four segments that need 100, 50, 25 and 2 usable host addresses. Use variable-length subnet masks and allocate the largest segment first, from the lowest free address. For each segment give the prefix length, the network address, the usable host range and the broadcast address, and explain why allocating the largest first is the safe order.',
      modelAnswer:
        'A subnet needs hosts + 2 addresses, rounded up to a power of two. The 100-host segment needs 128 addresses, so it is 192.168.50.0/25, hosts .1 to .126, broadcast .127. The 50-host segment needs 64, so 192.168.50.128/26, hosts .129 to .190, broadcast .191. The 25-host segment needs 32, so 192.168.50.192/27, hosts .193 to .222, broadcast .223. The 2-host link needs 4, so 192.168.50.224/30, hosts .225 and .226, broadcast .227. The addresses .228 to .255 stay free. Each block must start at a multiple of its own size. Placing the largest block first keeps every later block aligned and leaves one unbroken free area at the end. If small blocks went first, they could sit at addresses that break the alignment of a large block and waste space.',
      rubric: [
        'Sizes are chosen as hosts + 2 rounded up to a power of two: 128, 64, 32 and 4.',
        'Prefix lengths /25, /26, /27 and /30 with the right network addresses.',
        'Usable ranges and broadcast addresses are correct for all four.',
        'Explains the alignment reason for placing the largest block first.',
      ],
      marks: 7,
    },
    {
      kind: 'WRITTEN',
      topic: 'routing',
      prompt:
        'Routers A, B and C are in a line A - B - C with every link at cost 1, and all use distance-vector routing with periodic exchange. The link B - C fails. (a) Show the first four cost values for C that appear in the tables of B and A, assuming B receives A vector before B tells A about the failure. (b) Name the problem and say why it happens. (c) Show how split horizon with poisoned reverse stops it in this case. (d) State what limit RIP uses to end it.',
      modelAnswer:
        'Before the failure, A reaches C at cost 2 through B. When B - C fails, B marks C as unreachable but then receives A advertisement of C at cost 2, so B accepts it and sets C = 3 via A. Next A hears B and sets C = 4 via B. Then B sets 5 and A sets 6, so the sequence of values is 3, 4, 5, 6 and so on. This is count to infinity: neither router knows that the advertised route runs back through itself, so they keep raising each other. With poisoned reverse, A reaches C through B, so it advertises C = infinity to B. B ignores that route, finds no alternative and keeps C unreachable immediately. RIP treats a cost of 16 as infinity, so the count stops after a bounded number of exchanges.',
      rubric: [
        'Shows B = 3 via A, then A = 4, then B = 5, then A = 6.',
        'Names count to infinity and explains the loop: each router relies on a route through the other.',
        'Poisoned reverse: A advertises C as infinite to B because its route to C goes through B.',
        'RIP limit of 16 hops as infinity.',
      ],
      marks: 7,
    },
    {
      kind: 'WRITTEN',
      topic: 'transport-application',
      prompt:
        'A client with initial sequence number 500 opens a TCP connection to a server with initial sequence number 7000. (a) Write the three handshake segments with their flags, sequence numbers and acknowledgement numbers. (b) The client then sends 300 bytes and the server replies with 100 bytes. Give the sequence and acknowledgement numbers of those segments and of their acknowledgements. (c) Explain why a two-way handshake is not enough.',
      modelAnswer:
        'The client sends SYN with seq = 500. The server answers SYN+ACK with seq = 7000 and ack = 501, because a SYN uses up one sequence number. The client sends ACK with seq = 501 and ack = 7001. The client then sends 300 bytes with seq = 501, and the server acknowledges with ack = 801. The server sends its 100 bytes with seq = 7001, and the client acknowledges with ack = 7101. A two-way handshake is not enough for two reasons. The server must learn that the client received its own initial number, which only the third segment confirms, and each side must confirm the other chosen number. Also, an old delayed duplicate SYN could arrive and make the server open a connection that the client never wanted. The third segment lets the client reject it with a reset.',
      rubric: [
        'SYN seq = 500, SYN+ACK seq = 7000 ack = 501, ACK seq = 501 ack = 7001.',
        'Notes that SYN consumes one sequence number.',
        'Data segment seq = 501 acknowledged by 801, reply seq = 7001 acknowledged by 7101.',
        'Explains the need to confirm both initial numbers and to reject old duplicate SYNs.',
      ],
      marks: 7,
    },
    {
      kind: 'WRITTEN',
      topic: 'medium-access-lans',
      prompt:
        'A CSMA/CD Ethernet runs at 10 Mbps and its two farthest stations are 2500 m apart, with signals travelling at 2 * 10^8 m/s. (a) Derive the minimum frame size, in bits, and explain why the frame must be that long. (b) Take the slot time as the round-trip time. After the third collision of a frame, a station picks K at random from 0 to 7. What is the longest wait before it tries again, and why does the range double after each collision?',
      modelAnswer:
        'A sender detects a collision only while it is still transmitting. The worst case is a collision at the far end, whose signal needs a full round trip of 2 * Tp to come back. So the frame time must be at least 2 * Tp. Here Tp = 2500 / (2 * 10^8) = 12.5 microseconds, so 2 * Tp = 25 microseconds. At 10 Mbps that is 25 * 10^-6 * 10 * 10^6 = 250 bits, so the minimum frame is 250 bits, about 32 bytes. A shorter frame could finish before the collision is heard and be sent as if successful. The slot time is 25 microseconds. After the third collision K is in 0 to 7, so the longest wait is 7 * 25 = 175 microseconds. The range doubles after each collision because more collisions suggest more contenders, so a wider spread makes a repeat collision less likely.',
      rubric: [
        'States the frame time must be at least the round-trip time, because detection happens only while sending.',
        'Computes Tp = 12.5 microseconds and a minimum frame of 250 bits.',
        'Slot time 25 microseconds and the longest wait 7 * 25 = 175 microseconds.',
        'Explains that doubling widens the range as the number of contenders seems larger.',
      ],
      marks: 7,
    },
  ],
};
