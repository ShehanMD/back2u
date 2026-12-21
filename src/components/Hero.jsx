
import { motion } from "motion/react";
import { useNavigate } from "react-router";

import {
    ArrowRight,
    ShieldCheck,
    PackagePlus,
    PackageCheck,
} from "lucide-react";

import heroImage from "../assets/back2u-hero.webp";

function Hero() {
    const navigate = useNavigate();

    return (
        <main>

            {/* Hero Section */}
            <section
                id="home"
                className="relative isolate overflow-hidden bg-slate-50"
            >

                {/* Background Decorations */}
                <div className="pointer-events-none absolute -left-24 top-10 -z-10 h-72 w-72 rounded-full bg-lime-200/60 blur-3xl" />

                <div className="pointer-events-none absolute -right-20 bottom-0 -z-10 h-80 w-80 rounded-full bg-indigo-100/70 blur-3xl" />


                {/* Mobile Background Image */}
                <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden md:hidden">
                    <img
                        src={heroImage}
                        alt=""
                        aria-hidden="true"
                        className="absolute -right-12 top-24 h-[430px] w-full object-contain object-right opacity-[0.20] mix-blend-multiply sm:top-28 sm:h-[500px] sm:opacity-[0.22]"
                    />
                </div>


                {/* Hero Content */}
                <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-14 px-5 pt-8 pb-6 md:grid-cols-2 md:gap-10 md:pt-16 md:pb-8 lg:px-8 lg:pt-5 lg:pb-10">

                    {/* Left Side - Main Content */}
                    <motion.div
                        initial={{ opacity: 0, y: 25 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.65, ease: "easeOut" }}
                        className="relative z-10"
                    >

                        {/* Main Heading */}
                        <h1 className="max-w-2xl text-2xl font-black leading-[1.12] tracking-tight text-slate-950 sm:text-6xl lg:text-5xl">
                            Lost something?
                            <br />

                            <span className="mt-2 block text-lime-500 lg:text-7xl">
                                Let's bring it Back2U.
                            </span>
                        </h1>


                        {/* Description */}
                        <p className="mt-6 max-w-lg text-xm leading-8 text-slate-600 sm:text-base" >
                            From lost student IDs to found keys, Back2U helps
                            campus communities reconnect belongings with
                            the people they belong to.
                        </p>


                        {/* Action Buttons */}
                        <div className="mt-9 flex flex-wrap items-center justify-center gap-4 md:justify-start">

                            {/* Lost Item Button */}
                            <motion.button
                                type="button"
                                onClick={() => navigate("/create-post/lost")}
                                whileHover={{ scale: 1.04, y: -3 }}
                                whileTap={{ scale: 0.96 }}
                                transition={{ duration: 0.2, ease: "easeOut" }}
                                className="group inline-flex cursor-pointer items-center gap-3 rounded-full border-0 bg-red-500 px-6 py-4 text-sm font-bold text-white shadow-lg shadow-red-500/20 transition-colors duration-200 hover:bg-red-600"
                            >
                                <PackagePlus size={19} />

                                Report Lost Item

                                <ArrowRight
                                    size={18}
                                    className="transition-transform duration-200 group-hover:translate-x-1"
                                />
                            </motion.button>


                            {/* Found Item Button */}
                            <motion.button
                                type="button"
                                onClick={() => navigate("/create-post/found")}
                                whileHover={{ scale: 1.04, y: -3 }}
                                whileTap={{ scale: 0.96 }}
                                transition={{ duration: 0.2, ease: "easeOut" }}
                                className="group inline-flex cursor-pointer items-center gap-3 rounded-full border-0 bg-lime-500 px-6 py-4 text-sm font-bold text-slate-950 shadow-lg shadow-lime-500/20 transition-colors duration-200 hover:bg-lime-400"
                            >
                                <PackageCheck size={19} />

                                Report Found Item

                                <ArrowRight
                                    size={18}
                                    className="transition-transform duration-200 group-hover:translate-x-1"
                                />
                            </motion.button>

                        </div>


                        {/* Small Trust Message */}
                        <div className="mt-9 flex items-center gap-3 text-sm text-slate-500">
                            A little help can make a big difference.
                        </div>

                    </motion.div>


                    {/* Right Side - Hero Image (Desktop) */}
                    <motion.div
                        initial={{ opacity: 0, y: 30, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{
                            duration: 0.7,
                            delay: 0.15,
                            ease: "easeOut",
                        }}
                        className="relative hidden min-h-[420px] w-full items-center justify-center md:flex lg:min-h-[520px]"
                    >

                        {/* Decorative Glow */}
                        <div className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-lime-200/50 blur-3xl" />

                        {/* Main Image */}
                        <motion.img
                            src={heroImage}
                            alt="Back2U lost and found illustration"
                            loading="eager"
                            decoding="async"
                            whileHover={{ scale: 1.025 }}
                            transition={{ duration: 0.3, ease: "easeOut" }}
                            className="relative z-10 w-full max-w-2xl object-contain mix-blend-multiply"
                        />

                    </motion.div>

                </div>
            </section>


            {/* How It Works Section */}
            <section
                id="how-it-works"
                className="bg-white py-20 sm:py-24"
            >

                <div className="mx-auto max-w-7xl px-5 lg:px-8">

                    <div className="mx-auto max-w-2xl text-center">

                        <h2 className="mt-auto text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
                            Three steps closer to a reunion.
                        </h2>

                        <p className="mt-4 leading-7 text-slate-500">
                            Whether you lost something or found something,
                            getting connected should be simple.
                        </p>
                    </div>


                    {/* Three Steps */}
                    <div className="mt-12 grid gap-5 md:grid-cols-3">

                        {[
                            {
                                number: "01",
                                title: "Post an Item",
                                description:
                                    "Report something you've lost or found on campus with a few simple details.",
                            },
                            {
                                number: "02",
                                title: "Spot a Match",
                                description:
                                    "Explore community posts and discover items that could match what you're looking for.",
                            },
                            {
                                number: "03",
                                title: "Reconnect",
                                description:
                                    "Receive a notification and connect with the other person to verify the item.",
                            },
                        ].map((step) => (
                            <motion.div
                                key={step.number}
                                whileHover={{ y: -5 }}
                                transition={{
                                    duration: 0.22,
                                    ease: "easeOut",
                                }}
                                className="rounded-3xl border border-slate-200 bg-slate-50 p-7 shadow-lg shadow-blue-500/50 transition-shadow duration-200 hover:shadow-lg"
                            >
                                <span className="text-sm font-black tracking-widest text-lime-600">
                                    STEP {step.number}
                                </span>

                                <h3 className="mt-5 text-xl font-bold text-slate-950">
                                    {step.title}
                                </h3>

                                <p className="mt-3 text-sm leading-7 text-slate-600">
                                    {step.description}
                                </p>
                            </motion.div>
                        ))}

                    </div>
                </div>
            </section>

        </main>
    );
}

export default Hero;
