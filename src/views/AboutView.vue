<template>
  <section class="page-wrap py-12 sm:py-16">
    <div class="max-w-3xl">
      <h1 class="font-display text-3xl font-bold tracking-tight text-mist-50 sm:text-4xl">
        About DataSpot GH
      </h1>
      <p class="mt-4 text-base leading-relaxed text-mist-300">
        DataSpot GH is a Ghanaian online shop for cheap data bundles and MTN AFA registrations.
        We help people in Ghana buy data online in minutes, without stress. Pay with Mobile Money
        and get your bundle sent to your number right after payment.
      </p>

      <h2 class="mt-10 font-display text-2xl font-bold tracking-tight text-mist-50">
        Cheap data in Ghana for every network
      </h2>
      <p class="mt-3 text-sm leading-relaxed text-mist-300 sm:text-base">
        Buy cheap MTN data, Telecel data bundles, AirtelTigo data bundles, and MashUp data bundles
        at clear prices in Ghana cedis. Pick your network, choose a bundle size, enter the phone
        number, and pay with MoMo. Guest checkout needs only a name and a phone number. Create a
        free account to save your numbers, see your order history, and reorder faster.
      </p>

      <h2 class="mt-10 font-display text-2xl font-bold tracking-tight text-mist-50">
        MTN AFA registration online
      </h2>
      <p class="mt-3 text-sm leading-relaxed text-mist-300 sm:text-base">
        You can also order MTN AFA registration from DataSpot GH. Add your name, phone number,
        Ghana Card details, date of birth, and location. Track your AFA order status from your
        dashboard.
      </p>

      <h2 class="mt-10 font-display text-2xl font-bold tracking-tight text-mist-50">
        Start your own data store
      </h2>
      <p class="mt-3 text-sm leading-relaxed text-mist-300 sm:text-base">
        DataSpot GH also helps people become data agents in Ghana. Agents get their own store
        link, set their own prices, sell data bundles and MTN AFA, and withdraw earnings to Mobile
        Money. Open your shop from your dashboard in a few steps.
      </p>

      <div class="mt-10 flex flex-col gap-3 sm:flex-row">
        <RouterLink
          to="/"
          class="rounded-xl bg-sun-400 px-6 py-3 text-center text-sm font-bold text-ink-950 transition-colors duration-150 hover:bg-sun-300"
        >
          Buy data bundles
        </RouterLink>
        <RouterLink
          to="/signup?type=agent"
          class="rounded-xl border border-ink-600 px-6 py-3 text-center text-sm font-semibold text-mist-100 transition-colors duration-150 hover:border-sun-400/60 hover:text-sun-300"
        >
          Become a data agent
        </RouterLink>
      </div>
    </div>
  </section>
</template>
