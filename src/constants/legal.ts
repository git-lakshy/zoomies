import { APP, SUPPORT_EMAIL } from '@/constants/config';

/** Saved with each new account, so change it whenever the wording changes. */
export const TERMS_VERSION = '2026-12-30';
export const LEGAL_DATE = '30 December 2026';

export interface LegalPage {
  title: string;
  /** The parts that matter most, in one breath each. */
  short: string[];
  sections: { title: string; body: string[] }[];
}

export const TERMS: LegalPage = {
  title: 'Terms of use',
  short: [
    'Zoomies is a notice board for students of one college. It does not run rides.',
    'Nothing is booked until the host says yes.',
    'You pay each other, for a fair share of the cost and nothing more.',
    'The college email check is not a background check. Use your judgement.',
  ],
  sections: [
    {
      title: 'Who can use it',
      body: [
        `You need a working @${APP.college.domain} email, and you have to be 18 or older. Use your real name and keep one account. The account is yours alone, so do not lend it to anyone.`,
      ],
    },
    {
      title: 'What Zoomies does, and what it does not',
      body: [
        'We show posts from students who have seats or need one, pass on requests, and give each ride a chat.',
        'We do not own cars, employ drivers or sell tickets. We do not check driving licences, vehicles or insurance. We cannot promise that a ride will happen, or that it will leave on time.',
      ],
    },
    {
      title: 'If you are offering seats',
      body: [
        'Post only a trip you are really making. Get the time, the route, the number of seats and the cost right, and update the post when something changes.',
        'If you drive, you need a valid licence and a car that is registered, insured and safe to be in. Offer only seats that have a seat belt. Never drive after drinking.',
        'If you booked a cab, the cab company has its own terms, and those apply too.',
      ],
    },
    {
      title: 'Money',
      body: [
        'Ask only for a share of what the trip costs: fuel, tolls, parking or the cab fare. Do not make a profit. Do not ask for money in advance.',
        'People settle up directly with each other. Zoomies does not collect, hold or refund anything.',
        'A private car with white number plates is not a taxi. The rules on carpooling in private cars differ from state to state, and Karnataka has said that apps need permission for it. Check what applies to you before you offer your own car.',
      ],
    },
    {
      title: 'Requests and cancelling',
      body: [
        'A request is a question. You have a seat only once the host accepts.',
        'A post from someone looking for a seat is not a booking, and neither is a chat about sharing a cab.',
        'Plans change. If yours do, cancel in the app as early as you can so the others can make their own.',
      ],
    },
    {
      title: 'How to treat people',
      body: [
        'No harassment, threats, hate or unwanted messages. If someone asks you to stop writing to them, stop.',
        'Do not post fake rides, share someone else’s details outside the ride, or carry anything illegal.',
      ],
    },
    {
      title: 'Looking after yourself',
      body: [
        'A tick next to a name means the person confirmed a college email. It says nothing else about them.',
        'Before you get in, check that the car and the person match the post. Tell someone where you are going. You can walk away from any ride, at any time, for any reason.',
        'In an emergency, call 112.',
      ],
    },
    {
      title: 'Reports and closed accounts',
      body: [
        'You can report or block anyone from their profile, their post or a chat. A person reads every report.',
        `We may hide a post or close an account that breaks these terms or puts people at risk. If you think we got it wrong, write to ${SUPPORT_EMAIL}.`,
      ],
    },
    {
      title: 'What we are responsible for',
      body: [
        'We look after the app. The ride itself is between the people in it. As far as the law allows, Zoomies is not liable for what happens on a trip, or for money, belongings or time lost because of one.',
        'Nothing here takes away a right the law gives you.',
      ],
    },
    {
      title: 'Changes, and which law applies',
      body: [
        'If we change something important, we will tell you in the app before it applies. You can close your account whenever you like by writing to us.',
        'Indian law applies to these terms, and disputes go to the courts in Bengaluru.',
      ],
    },
  ],
};

export const PRIVACY: LegalPage = {
  title: 'Privacy policy',
  short: [
    'Only confirmed students of your college can see your profile and posts.',
    'They never see your email. Zoomies does not ask for your phone number or your location.',
    'There are no ads, and we do not sell anything about you.',
  ],
  sections: [
    {
      title: 'What we keep',
      body: [
        'Your name, college email and password (scrambled, so we cannot read it). Your course, year and bio, if you add them.',
        'Your posts, requests, questions, chat messages and reactions. Reports you make, and who you have blocked.',
        'If you turn alerts on, an address for your phone so we can send them.',
        'When you agreed to the terms, and which version.',
      ],
    },
    {
      title: 'Who sees what',
      body: [
        'Confirmed students of your college see your name, bio and posts. They see your course and year unless you hide them.',
        'Only the people in a chat can read it. When someone reports a problem, the person who looks into it may read what was reported.',
        'If you block someone, neither of you sees the other’s posts, questions, profile or messages.',
      ],
    },
    {
      title: 'Who helps us run it',
      body: [
        'Supabase stores the data, Resend sends the confirmation email, and Expo delivers alerts to your phone. They handle it for us and for no other purpose.',
      ],
    },
    {
      title: 'What stays on your phone',
      body: [
        'Your login, the last places you searched and your ride reminders. Signing out removes the login.',
      ],
    },
    {
      title: 'How long we keep it',
      body: [
        'As long as you have an account. When it is closed, your profile, posts and messages are deleted with it.',
      ],
    },
    {
      title: 'Your choices',
      body: [
        'You can see and change your profile in the app. You can also ask us for a copy of your data, ask us to correct it, or ask us to delete it.',
        `Write to ${SUPPORT_EMAIL}. If you are not happy with the answer, you can complain to the Data Protection Board of India.`,
      ],
    },
  ],
};
