<template>
  <div class="container py-8">
    <h1 class="">Get in touch to start collaboration/projects with An-Nadaa</h1>
    <div class="grid gap-x-8 gap-y-8 mt-8 sm:grid-cols-2 sm:gap-y-20">
      <Card class="p-6 space-y-3 text-foreground">
        <h3 class="font-medium">Emails</h3>
        <p class="font-light text-dark-gray">
          You can contact us via those emails
        </p>

        <div>
          <h4>Collaborate</h4>
          <a> salam@an-nadaa.com</a>
        </div>
        <div>
          <h4>Press</h4>
          <a> media@an-nadaa.com</a>
        </div>

        <div>
          <h4>Technical</h4>
          <a> tech@an-nadaa.com</a>
        </div>

        <div>
          <h4>Join us</h4>
          <a> volunteer@an-nadaa.com</a>
        </div>

        <div>
          <h4>General enquiries</h4>
          <a> contact@an-nadaa.com</a>
        </div>
      </Card>
      <Card class="p-6 space-y-3 text-foreground">
        <h3 class="font-medium">Locations</h3>
        <div>
          <h4>Malaysia</h4>
          <p class="font-light text-dark-gray">
            Unit B-1-7 Streetmall Jalan Gerbang, Seksyen 15 <br />
            43650 Bandar Baru Bangi Selangor, Malaysia <br />
            Phone number <br />
            +60 19-605 3686 <br />
            Mon-Fri 9am to 5pm (GMT+8)
          </p>
        </div>
        <div>
          <h4>Nigeria</h4>
          <p class="font-light text-dark-gray">
            Plot No. 5 Road J, Zaria Bypass Layout, <br />
            Opposite Rochas Foundation, <br />
            Zaria, Kaduna State, Nigeria <br />
            Phone number <br />
            +234 813 901 7075 <br />
            +234 816 664 2626 <br />
            +234 913 132 2228 <br />
            Mon-Fri 8am to 5pm (GMT+1)
          </p>
        </div>
      </Card>
      <div>
        <h1>Send us a message</h1>
        <p class="mt-4 font-light text-dark-gray">
          We will get back to you as soon as we can.
        </p>
      </div>
      <Card class="p-6"> <ContactForm /> </Card>
    </div>
  </div>
</template>

<script setup lang="ts"></script>

<style scoped>
@reference "~/assets/css/tailwind.css";

h1 {
  @apply font-medium text-4xl text-balance;
}

h4 {
  @apply font-medium text-lg;
}

a {
  @apply text-dark-gray font-light underline text-base hover:cursor-pointer;
}
</style>
