import React from 'react';
import CategoryManager from '@/components/admin/CategoryManager';

const AdminCategories = () => {
  return (
    <div className="w-full">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100">Categorias</h1>
        <p className="text-gray-500 dark:text-gray-400">Gerencie as categorias de produtos da sua loja</p>
      </div>
      
      <CategoryManager />
    </div>
  );
};

export default AdminCategories;