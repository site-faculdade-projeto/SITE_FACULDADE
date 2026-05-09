import React from 'react';
import { motion } from 'framer-motion';
import { Gamepad2, Shirt, Watch, Smartphone, BookOpen, Gift, Percent, Package } from 'lucide-react';
import { useData } from '../context/DataContext';
import { isCategoryPublic } from '@/lib/categoryVisibility';

const categoryConfig = {
  'toys': { icon: Gamepad2, color: 'from-sky-400 to-blue-400' },
  'clothing': { icon: Shirt, color: 'from-pink-400 to-rose-400' },
  'accessories': { icon: Watch, color: 'from-yellow-400 to-orange-400' },
  'electronics': { icon: Smartphone, color: 'from-indigo-400 to-blue-500' },
  'educational': { icon: BookOpen, color: 'from-green-400 to-emerald-400' },
  'promotions': { icon: Percent, color: 'from-red-400 to-pink-400' },
  'default': { icon: Package, color: 'from-gray-400 to-slate-400' }
};

const Categories = ({ selectedCategory, onSelectCategory }) => {
  const { categories: dbCategories } = useData();
  const publicCategories = (dbCategories || []).filter(isCategoryPublic);

  const displayCategories = [
    { id: 'all', name: 'Todos os Produtos', icon: Gift, color: 'from-theme-primary to-theme-accent' },
    ...publicCategories.map(cat => {
      const config = categoryConfig[cat.slug] || categoryConfig['default'];
      return {
        id: String(cat.slug ?? cat.id),
        name: cat.name,
        icon: config.icon,
        color: config.color
      };
    })
  ];

  return (
    <section id="categories" className="py-16 px-4">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <h2 className="text-4xl md:text-5xl font-black text-gray-800 mb-4">
            Explore Nossas <span className="bg-gradient-to-r from-theme-secondary to-theme-primary bg-clip-text text-transparent">Categorias</span>
          </h2>
          <p className="text-lg text-gray-600">Encontre exatamente o que seus pequenos amam!</p>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
          {displayCategories.map((category, index) => {
            const Icon = category.icon;
            const isSelected = selectedCategory === category.id;
            
            return (
              <motion.button
                key={category.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ scale: 1.05, y: -5 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => onSelectCategory(category.id)}
                className={`relative group ${
                  isSelected ? 'ring-4 ring-theme-primary ring-offset-2' : ''
                }`}
              >
                <div className={`bg-gradient-to-br ${category.color} p-6 rounded-3xl shadow-lg hover:shadow-2xl transition-all duration-300 ${
                  isSelected ? 'scale-105' : ''
                }`}>
                  <Icon className="w-8 h-8 text-white mx-auto mb-2" />
                  <span className="text-white font-bold text-sm block">{category.name}</span>
                  
                  {isSelected && (
                    <motion.div
                      layoutId="categoryIndicator"
                      className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 w-2 h-2 bg-theme-primary rounded-full"
                    />
                  )}
                </div>

                <motion.div
                  className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                />
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default Categories;
