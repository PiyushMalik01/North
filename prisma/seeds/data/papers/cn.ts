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
        'A Go-Back-N sender with a window of 6 sends frames 0 to 5 back to back and has no further data. Frame 2 is lost and the other frames arrive. The receiver discards out-of-order frames and sends cumulative acknowledgements. After the timeout for frame 2, how many frames does the sender retransmit?',
      options: ['6', '4', '1', '3'],
      answer: 1,
      explanation: 'Go-Back-N resends the lost frame and every frame sent after it: frames 2, 3, 4 and 5, which is 4. Resending all 6 ignores that frames 0 and 1 were acknowledged, and 1 would be Selective Repeat.',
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
      options: ['0.303', '0.368', '0.092', '0.184'],
      answer: 3,
      explanation: 'S = 0.5 * e^(-1) = 0.5 * 0.3679, which is about 0.184. The value 0.303 would be slotted ALOHA at the same load, and 0.368 is e^(-1) without the factor G.',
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
        'An IPv4 datagram has a header length (IHL) field of 7 and a total length field of 1000. How many bytes of data does the datagram carry after its header?',
      options: ['944', '980', '972', '993'],
      answer: 2,
      explanation: 'The IHL counts 4-byte words, so the header is 7 * 4 = 28 bytes and the data is 1000 - 28 = 972. Counting IHL in bytes gives 993, assuming the 20-byte default gives 980, and 8-byte words give 944.',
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
        'Five routers A to E run link-state routing. The link costs are A-B 2, A-C 4, B-C 3, B-D 5, C-D 1, C-E 4 and D-E 2. (a) Run Dijkstra from A, showing the settled order and the distances. (b) Give the shortest-path tree and the forwarding table of A, as destination and next hop. (c) The link C-D now fails. Which distances and next hops at A change? (d) Why do all routers compute consistent trees, and what must be flooded for that?',
      modelAnswer:
        'Start with A at 0. Settle A, giving B = 2 and C = 4. Settle B: C stays 4 because 2 + 3 = 5, and D = 7. Settle C: D drops to 5 and E = 8. Settle D: E drops to 7. Settle E. The order is A, B, C, D, E with distances 2, 4, 5 and 7. The tree uses A-B, A-C, C-D and D-E, so A sends to B directly and to C, D and E with next hop C. If C-D fails, D is reachable only through B, at distance 7, so its next hop becomes B. E is reached by the direct link C-E at 8, so its next hop stays C but its distance rises from 7 to 8. Every router floods its own link costs to all others, so all hold the same database and run the same Dijkstra, which keeps the trees consistent.',
      rubric: [
        'Settled order A, B, C, D, E with distances 2, 4, 5 and 7.',
        'Tree A-B, A-C, C-D, D-E and the forwarding table: B via B, and C, D, E via C.',
        'After the failure D is 7 via B and E is 8 via C, with no other next hop changing.',
        'Each router floods its link costs, so all hold one database and run the same algorithm.',
      ],
      marks: 7,
    },
    {
      kind: 'WRITTEN',
      topic: 'transport-application',
      prompt:
        'A client with initial sequence number 500 opens a TCP connection to a server with initial sequence number 7000. (a) Write the three handshake segments with their flags, sequence numbers and acknowledgement numbers. (b) The client then sends 300 bytes, and the server replies with 100 bytes in one segment that also acknowledges the client data. Give the sequence and acknowledgement numbers of both data segments and of the final acknowledgement from the client. (c) Explain why a two-way handshake is not enough.',
      modelAnswer:
        'The client sends SYN with seq = 500. The server answers SYN+ACK with seq = 7000 and ack = 501, because a SYN uses up one sequence number. The client sends ACK with seq = 501 and ack = 7001. The client then sends its 300 bytes with seq = 501 and ack = 7001. The server replies with its 100 bytes in a segment with seq = 7001 and ack = 801, so the acknowledgement of the client data travels in the same segment. The client then acknowledges with seq = 801 and ack = 7101. A two-way handshake is not enough for two reasons. The server must learn that the client received its own initial number, which only the third segment confirms, and each side must confirm the other chosen number. Also, an old delayed duplicate SYN could arrive and make the server open a connection that the client never wanted. The third segment lets the client reject it with a reset.',
      rubric: [
        'SYN seq = 500, SYN+ACK seq = 7000 ack = 501, ACK seq = 501 ack = 7001.',
        'Notes that SYN consumes one sequence number.',
        'Data segment seq = 501 acknowledged by 801, reply seq = 7001 acknowledged by 7101.',
        'Gives the ack field of each data segment: 7001 on the client data and 801 on the server reply.',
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
