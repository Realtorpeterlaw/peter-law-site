// Client reviews shown on the home page under "Recent Closing".
// The words are the clients' own, exactly as they wrote them. "…" marks where a review was shortened or where
// the copy Peter supplied was cut off. text: '' = a five-star rating left without a written comment.
export interface Testimonial { name: string; date: string; stars: number; text: string; }

export const testimonials: Testimonial[] = [
  { name: 'Navjyot S.', date: '2026-09-02', stars: 5, text: '5/5 Recommended to others looking. Got me a great unit in a competitive market. Words can’t express how thankful i am, thank you Peter!!' },
  { name: 'Alice C.', date: '2026-06-03', stars: 5, text: 'Peter is an amazing agent to work with. He is so knowledgeable and helped us find our perfect rental unit.' },
  { name: 'Jethro M.', date: '2026-05-08', stars: 5, text: 'Peter’s a great Realtor. Moving to Toronto after many years and adjusting to the Rental process was difficult BUT Peter was able to help me navigate and make the process seamless and smooth. Much appreciated, definitely RECCOMEND' },
  { name: 'David N.', date: '2026-05-07', stars: 5, text: 'Peter Law was absolutely outstanding throughout my condo search and purchase process. From start to finish, he went above and beyond to help me secure the exact condo I wanted. In a competitive market, Peter was responsive, strategic, patient, and genuinely had my best interests in mind every step of the way. What really stood out was his dedication — he put in the extra effort behind the scenes, advocated strongly on my behalf, and made the entire process feel smooth and stress-free. His knowledge of the condo market, attention to detail, and professionalism gave me a lot of confidence throughout the transaction. If you’re looking for a realtor who truly cares about his clients and will go the extra mile to deliver results, get Peter Law' },
  { name: 'Med Oussama N.', date: '2026-04-05', stars: 5, text: 'Working with Peter was the best experience compared to other Realtors. Professional, quick, responsive, and knowledgeable + FREE RIDES (especially with high current gas rates). Definitely Recommended, thanks Peter!' },
  { name: 'Olu O.', date: '2025-08-17', stars: 5, text: 'I had the absolute pleasure of working with Peter in securing an apartment for my family, and I cannot recommend him enough. He is exceptionally professional, dependable, and patient. From the very beginning, Peter took the time to understand our needs and priorities, and he guided me every step of the way in making the right choice for my family’s home. What stood out most was his commitment and reliability—I could always count on him to provide honest advice, prompt responses, and detailed information. His patience and calm demeanor made the entire process stress-free, even when decisions felt overwhelming. Peter’s knowledge of the market, combined with his genuine care for his clients, makes him an outstanding realtor. …' },
  { name: 'Gopi S.', date: '2026-04-14', stars: 5, text: 'Very polite, friendly and helpful. Recommended.' },
  { name: 'Ricky T.', date: '2026-02-27', stars: 5, text: 'Professional, easy-going, and responsive. … Highly vouch for Peter 5/5!!' },
  { name: 'Nethanel C.', date: '2025-10-10', stars: 5, text: 'Had the pleasure of working with Peter. Much appreciated !' },
  { name: 'Olha V.', date: '2026-04-22', stars: 5, text: '' },
  { name: 'Shylan A.', date: '2025-12-31', stars: 5, text: '' },
];
