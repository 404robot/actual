#pragma once

#include <string>
#include <variant>

#include <NitroModules/Null.hpp>

namespace margelo::nitro::actualbudget::sqlite {

// The type Nitrogen generates for `string | number | null`
using SqlValue = std::variant<margelo::nitro::NullType, std::string, double>;

// Whole numbers are stored as SQLite integers. Everything that comes from
// JavaScript is a double, and a text column would otherwise turn 5 into "5.0".
inline bool isWholeNumber(double value) {
  constexpr double kMaxSafeInteger = 9007199254740991.0;
  return value >= -kMaxSafeInteger && value <= kMaxSafeInteger &&
         value == static_cast<double>(static_cast<long long>(value));
}

} // namespace margelo::nitro::actualbudget::sqlite
