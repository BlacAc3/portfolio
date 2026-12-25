import ContactDetails from "../components/Contact/ContactDetails";
import ContactForm from "../components/Contact/ContactForm";

const Contact = () => (
  <div className="mx-auto grid max-w-7xl gap-x-12 gap-y-14 px-5 pb-24 pt-28 sm:px-6 md:px-8 md:pb-36 md:pt-36 lg:grid-cols-12">
    <div className="lg:col-span-5">
      <h1 className="text-[clamp(3rem,8.6vw,112px)] font-black uppercase leading-[0.88] tracking-[-0.06em]">
        Let&apos;s <br />
        <span className="text-accent">talk</span>
      </h1>
      <p className="mt-7 max-w-[30rem] text-lg leading-relaxed text-muted md:mt-9 md:text-xl md:leading-relaxed">
        Have an idea that needs a high-fidelity touch? Send it over — it lands in my inbox, not a queue.
      </p>
      <ContactDetails className="mt-12 hidden lg:block" />
    </div>
    <div className="lg:col-span-7">
      <ContactForm />
    </div>
    <ContactDetails className="lg:hidden" />
  </div>
);

export default Contact;
