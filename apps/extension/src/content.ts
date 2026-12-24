import { guardDropButtons } from '@before-you-drop/panel';

/*
 * The whole extension. It reads the student's facts from the page, works out the cost here in the
 * browser, and shows the panel. It has no permissions, sends nothing and stores nothing.
 */
guardDropButtons({ owner: 'extension' });
