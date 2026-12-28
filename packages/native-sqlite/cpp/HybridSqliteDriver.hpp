#pragma once

#include "HybridSqliteDriverSpec.hpp"

namespace margelo::nitro::actualbudget::sqlite {

class HybridSqliteDriver : public HybridSqliteDriverSpec {
public:
  HybridSqliteDriver() : HybridObject(TAG) {}

  std::shared_ptr<HybridSqliteDatabaseSpec>
  open(const std::string& path) override;
};

} // namespace margelo::nitro::actualbudget::sqlite
