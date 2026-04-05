import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Rocket, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';

const Hero = () => {
  return (
    <section id="home" className="relative pt-32 pb-20 px-4 overflow-hidden">
      <div className="absolute inset-0 overflow-hidden">
        <motion.div
          animate={{
            rotate: 360,
          }}
          transition={{
            duration: 20,
            repeat: Infinity,
            ease: 'linear',
          }}
          className="absolute -top-20 -left-20 w-96 h-96 bg-gradient-to-br from-theme-secondary/30 to-theme-primary/30 rounded-full blur-3xl"
        />
        <motion.div
          animate={{
            rotate: -360,
          }}
          transition={{
            duration: 25,
            repeat: Infinity,
            ease: 'linear',
          }}
          className="absolute -bottom-20 -right-20 w-96 h-96 bg-gradient-to-br from-theme-accent/30 to-yellow-300/30 rounded-full blur-3xl"
        />
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center lg:text-left"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
              className="inline-flex items-center gap-2 bg-gradient-to-r from-yellow-400 to-orange-400 text-white px-4 py-2 rounded-full mb-6 shadow-lg"
            >
              <Sparkles className="w-4 h-4" />
              <span className="font-bold text-sm">Novidades Diárias!</span>
            </motion.div>

            <h1 className="text-5xl md:text-7xl font-black mb-6 leading-tight">
              <span className="bg-gradient-to-r from-theme-secondary via-theme-primary to-theme-accent bg-clip-text text-transparent">
                Mágico
              </span>
              <br />
              <span className="text-gray-800">
                Mundo para Crianças
              </span>
            </h1>

            <p className="text-xl text-gray-600 mb-8 leading-relaxed">
              Descubra brinquedos incríveis, roupas da moda e produtos educativos que despertam a imaginação e trazem alegria sem fim!
            </p>

            <div className="flex flex-wrap gap-4 justify-center lg:justify-start">
              <Button
                size="lg"
                className="bg-gradient-to-r from-theme-secondary via-theme-primary to-theme-accent hover:opacity-90 text-white font-bold rounded-full px-8 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105"
              >
                <Rocket className="w-5 h-5 mr-2" />
                Comprar Agora
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="border-2 border-theme-primary text-theme-primary hover:bg-theme-primary/10 font-bold rounded-full px-8 shadow-lg hover:shadow-xl transition-all duration-300"
              >
                <Star className="w-5 h-5 mr-2" />
                Ver Coleção
              </Button>
            </div>

            <div className="mt-12 flex flex-wrap gap-8 justify-center lg:justify-start">
              <div className="text-center">
                <div className="text-3xl font-black text-theme-primary">500+</div>
                <div className="text-sm text-gray-600 font-semibold">Produtos</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-black text-pink-600">10k+</div>
                <div className="text-sm text-gray-600 font-semibold">Crianças Felizes</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-black text-sky-600">4.9★</div>
                <div className="text-sm text-gray-600 font-semibold">Avaliação</div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            className="relative"
          >
            <motion.div
              animate={{
                y: [0, -20, 0],
              }}
              transition={{
                duration: 4,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="relative"
            >
              <img 
                className="w-full h-auto rounded-3xl shadow-2xl"
                alt="Happy children playing with colorful toys"
               src="https://images.unsplash.com/photo-1567746512136-f005499a7575" />
              
              <motion.div
                animate={{
                  rotate: [0, 10, -10, 0],
                }}
                transition={{
                  duration: 3,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="absolute -top-6 -right-6 bg-gradient-to-br from-yellow-400 to-orange-400 p-4 rounded-2xl shadow-xl"
              >
                <Sparkles className="w-8 h-8 text-white" />
              </motion.div>

              <motion.div
                animate={{
                  scale: [1, 1.1, 1],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="absolute -bottom-6 -left-6 bg-gradient-to-br from-theme-accent to-theme-primary p-4 rounded-2xl shadow-xl"
              >
                <Star className="w-8 h-8 text-white" />
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
