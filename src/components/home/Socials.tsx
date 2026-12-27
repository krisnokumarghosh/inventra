import { Link } from "@heroui/react";
import { FaFacebookF, FaInstagram, FaLinkedinIn, FaXTwitter } from "react-icons/fa6";

const SOCIALS = [
  { name: "X", Icon: FaXTwitter },
  { name: "Instagram", Icon: FaInstagram },
  { name: "Facebook", Icon: FaFacebookF },
  { name: "LinkedIn", Icon: FaLinkedinIn },
];

/** Outlined social pills in the surrounding text colour. */
export default function Socials() {
  return (
    <ul className="flex gap-3">
      {SOCIALS.map(({ name, Icon }) => (
        <li key={name}>
          <Link
            href="#top"
            aria-label={`Inventra on ${name}`}
            className="grid h-12 w-15 place-items-center shape-pill border border-current text-current no-underline transition-colors duration-300 hover:border-yellow hover:bg-yellow hover:text-on-accent"
          >
            <Icon aria-hidden="true" className="size-4.5" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
