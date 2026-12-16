/* bonfire.thecrossroads.workers.dev: Bonfire Ice Breaker, the get-to-know-you game for up to 40 people, and Lights
   Out (/night), one night of wolves at camp for 3 to 12, run from the host's phone, and Signal Divide (/divide), two
   zones and hidden teams for 12 to 15, run by the server itself, and Jingle Mingle (/christmas), the Christmas
   pre-service mixer people drop into. The pages are built by
   huddle/build.py into static/bonfire/. The relay itself is shared: see relay.js. */
import { site, Room, Gate } from "./relay.js";
import phone from "../static/bonfire/phone.html";
import tv from "../static/bonfire/tv.html";
import night from "../static/bonfire/night.html";
import divide from "../static/bonfire/divide.html";
import christmas from "../static/bonfire/christmas.html";

export default site({ phone, tv, pages: { "/night": night, "/divide": divide, "/christmas": christmas }, games: ["bonfire", "lights-out", "signal-divide", "jingle-mingle"] });
export { Room, Gate };
