export default function Servicios() {
  return (
    <section id="servicios" className="py-12 md:py-20">
      <div className="container mx-auto px-4">
        <h2 className="font-pacifico mb-8 md:mb-16 text-center text-4xl">Servicios Cercanos</h2>
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div className="rounded-lg bg-white p-8 shadow-md transition-shadow hover:shadow-lg dark:bg-gray-800">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900/40">
              <i className="ri-hospital-line text-3xl text-primary" />
            </div>
            <h3 className="mb-4 text-center text-xl font-bold">Centro de Salud</h3>
            <p className="mb-4 text-center text-gray-700 dark:text-gray-300">Centro de Salud de Ólvega, a 27 km de Ciria.</p>
            <ul className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
              <li><i className="ri-map-pin-line mr-2 text-primary" />Plaza de la Constitución 1, Ólvega</li>
              <li><i className="ri-phone-line mr-2 text-primary" /><a href="tel:+34976645589" className="hover:text-primary">+34 976 645 589</a></li>
              <li><i className="ri-time-line mr-2 text-primary" />L-V 08:00-15:00</li>
            </ul>
          </div>
          <div className="rounded-lg bg-white p-8 shadow-md transition-shadow hover:shadow-lg dark:bg-gray-800">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900/40">
              <i className="ri-medicine-bottle-line text-3xl text-primary" />
            </div>
            <h3 className="mb-4 text-center text-xl font-bold">Farmacias</h3>
            <p className="mb-4 text-center text-gray-700 dark:text-gray-300">Farmacias en Noviercas, Ólvega y Borobia.</p>
            <ul className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
              <li className="font-medium text-gray-900 dark:text-gray-100">Farmacia de Noviercas</li>
              <li><i className="ri-map-pin-line mr-2 text-primary" />Ana María Sastre Raposo · C/ San Antonio, 6, Noviercas</li>
              <li><i className="ri-phone-line mr-2 text-primary" /><a href="tel:+34975385058" className="hover:text-primary">+34 975 385 058</a></li>
              <li className="mt-2"><i className="ri-map-pin-line mr-2 text-primary" />C/ Cervantes, 5 - Ólvega (27 km)</li>
              <li><i className="ri-phone-line mr-2 text-primary" /><a href="tel:+34976645512" className="hover:text-primary">+34 976 645 512</a></li>
              <li className="mt-2"><i className="ri-map-pin-line mr-2 text-primary" />C/ Domiciano Ordóñez - Borobia (10 km)</li>
              <li><i className="ri-phone-line mr-2 text-primary" /><a href="tel:+34976465080" className="hover:text-primary">+34 976 465 080</a></li>
            </ul>
          </div>
          <div className="rounded-lg bg-white p-8 shadow-md transition-shadow hover:shadow-lg dark:bg-gray-800">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900/40">
              <i className="ri-shopping-cart-line text-3xl text-primary" />
            </div>
            <h3 className="mb-4 text-center text-xl font-bold">Otros Servicios</h3>
            <p className="mb-4 text-center text-gray-700 dark:text-gray-300">Comercios y servicios en Ólvega, Ágreda y Borobia.</p>
            <ul className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
              <li><i className="ri-map-pin-line mr-2 text-primary" />Supermercado DIA - Avda. Soria, 19, Ólvega</li>
              <li><i className="ri-time-line mr-2 text-primary" />L-S 09:00-21:00</li>
              <li><i className="ri-bank-line mr-2 text-primary" />Banco Santander - C/ Mayor, Ólvega</li>
              <li className="mt-4"><i className="ri-telescope-line mr-2 text-primary" /><a href="https://www.ccborobia.com" target="_blank" rel="noopener" className="hover:text-primary">Observatorio Astronómico de Borobia</a></li>
              <li><i className="ri-globe-line mr-2 text-primary" /><a href="https://www.ccborobia.com" target="_blank" rel="noopener" className="hover:text-primary">ccborobia.com</a></li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
