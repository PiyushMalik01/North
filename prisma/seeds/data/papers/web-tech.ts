import type { SeedPaper } from './types';

export const paper: SeedPaper = {
  slug: 'web-tech-practice-1',
  subject: 'web-tech',
  title: 'North practice paper: Web Technologies',
  minutes: 60,
  questions: [
    {
      kind: 'CHOICE',
      topic: 'html-document-structure',
      prompt:
        'A browser parses this markup, which has no tbody in the source: <table><tr><td>1</td><td>2</td></tr><tr><td>3</td></tr></table>. How many element nodes are in the resulting DOM subtree rooted at the table, counting the table itself?',
      options: ['5', '6', '7', '8'],
      answer: 2,
      explanation: 'The parser inserts a tbody, so the elements are table, tbody, two tr and three td, which makes 1 + 1 + 2 + 3 = 7.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'html-document-structure',
      prompt:
        'A page holds <form method="get" action="/find"> with the fields <input name="q" value="north">, <input type="checkbox" name="t" value="x" checked>, <input type="checkbox" name="t" value="y"> and <input type="submit" name="go" value="Go">. The user changes nothing and clicks the Go button. Which query string is sent?',
      options: ['q=north&t=x&go=Go', 'q=north&t=x&t=y&go=Go', 'q=north&t=x', 'q=north&t=x&t=y'],
      answer: 0,
      explanation: 'An unchecked checkbox is not submitted, so only t=x is sent. The submit button that was used is included, so go=Go is added.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'css',
      prompt:
        'The markup is <ul id="nav"><li class="item"><a href="/">Home</a></li></ul> and the pointer is over the link. All four rules below match and each sets color, with no !important. Which declaration wins?',
      options: ['ul#nav li.item a', 'ul li a:hover', 'body #nav a', '#nav .item a:hover'],
      answer: 3,
      explanation: 'The specificities are (1,1,3), (0,1,3), (1,0,2) and (1,2,1) as id, class and element counts. Classes are compared before elements, so (1,2,1) is highest.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'css',
      prompt:
        'A flex container is 600px wide with no gap. It holds three items with flex-basis: 100px and flex-grow values of 1, 2 and 3, and no padding, border or margin. The free space is shared in proportion to flex-grow. How wide is the third item?',
      options: ['150px', '250px', '300px', '200px'],
      answer: 1,
      explanation: 'The free space is 600 - 3 * 100 = 300px, and the third item takes 3/6 of it, which is 150px, on top of its basis of 100px: 250px. The value 150px forgets the basis and 300px applies the ratio to the whole width.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'javascript-in-the-browser',
      prompt:
        'This script runs: console.log("A"); setTimeout(() => console.log("B"), 0); Promise.resolve().then(() => console.log("C")); (async () => { console.log("D"); await null; console.log("E"); })(); console.log("F"); In which order are the letters printed?',
      options: ['A D F E C B', 'A D F C E B', 'A F D C E B', 'A D F B C E'],
      answer: 1,
      explanation: 'A, D and F are synchronous. The microtask for C was queued before the continuation after await, so C then E run next, and the timer callback B comes last.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'javascript-in-the-browser',
      prompt:
        'What does this expression evaluate to? [1, 2, 3, 4, 5].filter(n => n % 2 === 1).map(n => n * n).reduce((a, b) => a + b, 10)',
      options: ['35', '19', '30', '45'],
      answer: 3,
      explanation: 'The filter keeps 1, 3 and 5, the map gives 1, 9 and 25, and the reduce adds them to the start value 10: 10 + 35 = 45. The value 35 forgets the start value, 19 skips the map and 30 filters the even numbers.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'http-client-server',
      prompt:
        'A server answers a request at 10:00:00 with Cache-Control: max-age=300 and an ETag. A browser cache then sees requests for the same URL at 10:01, 10:04 and 10:06. Not counting the original 10:00 fetch, how many of these three requests reach the server, assuming the browser follows the standard rules?',
      options: ['1', '0', '2', '3'],
      answer: 0,
      explanation: 'The response stays fresh until 10:05, so the 10:01 and 10:04 requests are answered from cache. Only the 10:06 request is stale and must be revalidated with the server.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'http-client-server',
      prompt:
        'A browser requests /a. The server replies 301 with Location: /b. The browser requests /b and gets 302 with Location: /c. It requests /c and receives 200. How many requests does the browser send, and what does the address bar show at the end?',
      options: [
        '2 requests, address bar shows /b',
        '3 requests, address bar shows /a',
        '3 requests, address bar shows /c',
        '2 requests, address bar shows /c',
      ],
      answer: 2,
      explanation: 'Each hop is a separate request: /a, /b and /c. The browser follows both redirects and shows the final URL, /c.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'server-side-data-exchange',
      prompt:
        'Let s = \'{"a":[1,2,{"b":3}],"c":null}\' be a JSON string. What is the value of JSON.parse(s).a[2].b + JSON.parse(s).a.length?',
      options: ['3', '5', '33', '6'],
      answer: 3,
      explanation: 'The element a[2] is the object {"b":3}, so its b is 3. The array a has 3 elements, so the sum of two numbers is 3 + 3 = 6.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'server-side-data-exchange',
      prompt:
        'A list API is paged with limit and offset, where offset counts items skipped and the first page has offset 0. It holds 150 items in total. The request is GET /posts?limit=20&offset=60. Which page of how many pages is this?',
      options: ['page 3 of 8', 'page 4 of 8', 'page 4 of 7', 'page 3 of 7'],
      answer: 1,
      explanation: 'Offset 60 with 20 per page skips 3 pages, so this is page 4. The total is ceil(150 / 20) = 8 pages.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'web-security-basics',
      prompt:
        'A password is 8 characters, each chosen uniformly from the 36 lowercase letters and digits. An attacker with the stolen hash can test 10^9 guesses per second. What is the worst-case time to try every possible password?',
      options: ['78 seconds', '7.8 hours', '47 minutes', '28 seconds'],
      answer: 2,
      explanation: 'There are 36^8, about 2.82 * 10^12, passwords. Dividing by 10^9 per second gives about 2821 seconds, which is about 47 minutes.',
      marks: 1,
    },
    {
      kind: 'CHOICE',
      topic: 'web-security-basics',
      prompt:
        'A login handler builds the query "SELECT * FROM users WHERE name=\'" + n + "\' AND pw=\'" + p + "\'" by string concatenation. In a dialect where -- starts a comment, an attacker enters n = admin\'-- and any p. What happens?',
      options: [
        'Only name = admin is tested, because the password test becomes a comment',
        'Every row is returned, because the condition is always true',
        'The query is rejected as a syntax error because of the stray quote',
        'The password is still tested, so the login fails with a wrong password',
      ],
      answer: 0,
      explanation: 'The query becomes ... WHERE name=\'admin\'--\' AND pw=\'...\', so the closing quote ends the name test and the rest is a comment. Parameterised queries prevent this.',
      marks: 1,
    },
    {
      kind: 'WRITTEN',
      topic: 'css',
      prompt:
        'A flex container is 600px wide with no gap and holds three items with flex: 1 1 100px, flex: 1 1 100px and flex: 2 1 200px (grow, shrink, basis). (a) Compute the width of each item. (b) The container is narrowed to 300px. Compute the widths again, showing how the shrink factors and the bases are used. (c) State the rule that decides which items shrink more.',
      modelAnswer:
        'The bases total 100 + 100 + 200 = 400px, so at 600px there is 200px of free space. It is shared by grow factor: 1 + 1 + 2 = 4 shares of 50px. The items become 100 + 50 = 150px, 150px and 200 + 100 = 300px, which add to 600px. At 300px the bases overflow by 100px. Shrinking is weighted by shrink factor times basis, so the weights are 100, 100 and 200, a total of 400. Each item loses overflow times its weight over the total: 100 * 100 / 400 = 25px for the first two and 100 * 200 / 400 = 50px for the third. The widths are 75px, 75px and 150px, which add to 300px. The rule is that an item with a larger basis shrinks by a larger amount, so that items keep their proportions, unless min-width or content size prevents it.',
      rubric: [
        'Free space 200px is shared by grow factors 1, 1 and 2.',
        'Widths at 600px are 150px, 150px and 300px.',
        'Shrink weights are shrink factor times basis: 100, 100 and 200.',
        'Widths at 300px are 75px, 75px and 150px.',
        'States that larger bases shrink more in absolute terms.',
      ],
      marks: 7,
    },
    {
      kind: 'WRITTEN',
      topic: 'javascript-in-the-browser',
      prompt:
        'A to-do page shows a ul with 1000 li items, each holding a button with the class remove, and items are added and removed while the page is open. Compare attaching a click listener to every button with using one delegated listener on the ul. Show the delegated handler, and say what event bubbling and event.target have to do with it. Name two advantages and one limitation of delegation.',
      modelAnswer:
        'With one listener per button the page registers 1000 handlers, and every item added later needs its own listener, which is easy to forget. With delegation there is one handler: list.addEventListener("click", (e) => { const btn = e.target.closest("button.remove"); if (!btn || !list.contains(btn)) return; btn.closest("li").remove(); }). A click on a button bubbles up through its li to the ul, so the ul handler sees it. event.target is the element actually clicked, and closest finds the button even if the click landed on an icon inside it. Advantages: far fewer listeners and less memory, and items added later work without extra code. A limitation is that the event must bubble. Events such as focus and blur do not, so focusin must be used, and a handler on a child that calls stopPropagation hides the event from the list.',
      rubric: [
        'Describes the cost of 1000 listeners and the need to re-attach for new items.',
        'Shows one listener on the ul that uses event.target.closest to find the button.',
        'Explains that the click bubbles from the button up to the ul.',
        'Gives two advantages: less memory and dynamic items work.',
        'Names a limitation: non-bubbling events or stopPropagation.',
      ],
      marks: 7,
    },
    {
      kind: 'WRITTEN',
      topic: 'http-client-server',
      prompt:
        'Every network round trip between a browser and a server takes 40 ms. The DNS answer takes 1 round trip, the TCP handshake 1, a full TLS 1.2 handshake 2 and an HTTP request with its response 1. Ignore processing and transmission time. (a) How long until the first byte of the response arrives for the first request to a new server? (b) How long if TLS 1.3 is used, which needs 1 round trip? (c) How long does a second request take on the same open connection, and why? (d) Say what this shows about persistent connections.',
      modelAnswer:
        'The steps for a first request run one after the other. DNS takes 1 round trip, TCP takes 1, TLS 1.2 takes 2 and the request takes 1, so there are 5 round trips and 5 * 40 = 200 ms. With TLS 1.3 the handshake takes 1 round trip instead of 2, so there are 4 round trips and 4 * 40 = 160 ms. A second request on the same open connection needs no new DNS lookup, TCP handshake or TLS handshake, so it takes only the request and response, 1 round trip, which is 40 ms. This shows that most of the delay of a first request is set-up cost and not data transfer. Persistent connections, and HTTP/2 multiplexing on one connection, spread the set-up over many requests, so later requests are about five times faster in this example.',
      rubric: [
        'Counts 1 + 1 + 2 + 1 = 5 round trips for 200 ms.',
        'TLS 1.3 gives 4 round trips and 160 ms.',
        'A second request on the open connection takes 1 round trip, 40 ms, because the set-up is already done.',
        'Concludes that persistent connections amortise the set-up cost.',
      ],
      marks: 7,
    },
    {
      kind: 'WRITTEN',
      topic: 'web-security-basics',
      prompt:
        'Compare stored cross-site scripting (XSS) and cross-site request forgery (CSRF). For each, give a short attack scenario, explain why the browser lets it work, and name one defence with the reason it works. Finish with one sentence on the key difference in what each attack abuses.',
      modelAnswer:
        'In stored XSS, an attacker saves a comment containing a script, and the site later inserts it unescaped into pages. The script runs in the victim browser with the origin of the site, so it can read data and act as the user. Output encoding, which turns the angle brackets into harmless text, stops the browser from treating the comment as code, and a Content-Security-Policy limits which scripts may run. In CSRF, the attacker page makes the victim browser send a request, for example a form post to a bank, and the browser automatically attaches the site session cookie. A SameSite cookie attribute or an unguessable CSRF token defeats it, because the forged request either lacks the cookie or lacks the token that the attacker cannot read. The key difference is that XSS abuses the trust a user has in a site, while CSRF abuses the trust a site has in the browser of a logged-in user.',
      rubric: [
        'Stored XSS scenario: unescaped saved input runs as script in the site origin.',
        'Defence for XSS: output encoding or a content security policy, with the reason.',
        'CSRF scenario: a cross-site request that the browser sends with the session cookie.',
        'Defence for CSRF: a SameSite cookie or a CSRF token, with the reason.',
        'States the difference between trust in the site and trust in the browser.',
      ],
      marks: 7,
    },
  ],
};
