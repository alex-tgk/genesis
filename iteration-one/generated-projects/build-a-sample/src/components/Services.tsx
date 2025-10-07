import { Wrench, Gauge, Droplet, Battery, Disc, Shield } from 'lucide-react'

interface Service {
  icon: React.ReactNode
  title: string
  description: string
  features: string[]
}

const Services = () => {
  const services: Service[] = [
    {
      icon: <Wrench className="h-8 w-8" />,
      title: 'General Repairs',
      description: 'Comprehensive diagnostic and repair services for all vehicle makes and models.',
      features: ['Engine diagnostics', 'Transmission repair', 'Electrical systems', 'AC/Heating repair']
    },
    {
      icon: <Disc className="h-8 w-8" />,
      title: 'Brake Service',
      description: 'Expert brake inspection, repair, and replacement to keep you safe on the road.',
      features: ['Brake pad replacement', 'Rotor resurfacing', 'Brake fluid flush', 'ABS diagnostics']
    },
    {
      icon: <Droplet className="h-8 w-8" />,
      title: 'Oil & Fluids',
      description: 'Regular maintenance services to extend your vehicle\'s life and performance.',
      features: ['Oil changes', 'Transmission fluid', 'Coolant service', 'Power steering']
    },
    {
      icon: <Battery className="h-8 w-8" />,
      title: 'Battery & Electrical',
      description: 'Complete electrical system diagnostics and battery replacement services.',
      features: ['Battery testing', 'Alternator repair', 'Starter replacement', 'Wiring repair']
    },
    {
      icon: <Gauge className="h-8 w-8" />,
      title: 'Engine Diagnostics',
      description: 'Advanced computer diagnostics to identify and resolve engine issues quickly.',
      features: ['Check engine light', 'Performance tuning', 'Emission testing', 'Sensor replacement']
    },
    {
      icon: <Shield className="h-8 w-8" />,
      title: 'Preventive Care',
      description: 'Scheduled maintenance to prevent problems before they start.',
      features: ['Multi-point inspection', 'Filter replacement', 'Belt & hose check', 'Tire rotation']
    }
  ]

  return (
    <section id="services" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">Our Services</h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Comprehensive automotive care from certified technicians using state-of-the-art equipment
          </p>
        </div>

        {/* Services Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {services.map((service, index) => (
            <div
              key={index}
              className="bg-white border-2 border-gray-200 rounded-xl p-8 hover:border-primary hover:shadow-xl transition-all duration-300 group"
            >
              <div className="bg-primary/10 text-primary w-16 h-16 rounded-lg flex items-center justify-center mb-6 group-hover:bg-primary group-hover:text-white transition-colors">
                {service.icon}
              </div>

              <h3 className="text-2xl font-bold text-gray-900 mb-3">{service.title}</h3>
              <p className="text-gray-600 mb-6">{service.description}</p>

              <ul className="space-y-2">
                {service.features.map((feature, idx) => (
                  <li key={idx} className="flex items-center text-gray-700">
                    <svg
                      className="h-5 w-5 text-primary mr-2 flex-shrink-0"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    {feature}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="mt-16 text-center">
          <p className="text-gray-600 mb-6">Need a service not listed? We can help!</p>
          <a
            href="#contact"
            className="inline-flex items-center bg-primary text-white px-8 py-4 rounded-lg hover:bg-primary/90 transition-colors font-semibold text-lg"
          >
            Request a Quote
          </a>
        </div>
      </div>
    </section>
  )
}

export default Services
