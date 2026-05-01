const db = require('./database');

async function migrateShippingFields() {
  try {
    const connection = await db.getConnection();
    
    console.log('🔄 Adicionando campos de frete e tipo de produto...');
    
    // Helper to add column if not exists
    const addColumn = async (colName, colDef) => {
        try {
            await connection.query(`ALTER TABLE products ADD COLUMN ${colName} ${colDef}`);
            console.log(`✅ Coluna ${colName} adicionada.`);
        } catch (error) {
            if (error.code === 'ER_DUP_FIELDNAME') {
                console.log(`ℹ️ Coluna ${colName} já existe.`);
            } else {
                throw error;
            }
        }
    };

    await addColumn('weight', 'DECIMAL(10, 3) NULL COMMENT "Peso em kg"');
    await addColumn('width', 'DECIMAL(10, 2) NULL COMMENT "Largura em cm"');
    await addColumn('height', 'DECIMAL(10, 2) NULL COMMENT "Altura em cm"');
    await addColumn('depth', 'DECIMAL(10, 2) NULL COMMENT "Profundidade em cm"');
    await addColumn('origin', 'VARCHAR(100) NULL COMMENT "Origem do produto"');
    await addColumn('product_type', 'VARCHAR(50) DEFAULT "standard" COMMENT "Tipo do produto"');
    await addColumn('shipping_category', 'VARCHAR(50) DEFAULT "normal" COMMENT "Categoria de frete"');

    console.log('✅ Migração de campos de frete concluída!');
    
    connection.release();
    process.exit(0);
  } catch (error) {
    console.error('❌ Erro na migração:', error);
    process.exit(1);
  }
}

migrateShippingFields();
