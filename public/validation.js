function validate(input) {
  const data = {};
  for (const [key, max] of Object.entries({
    registration: 40,
    name: 100,
    email: 254,
    department: 100,
    program: 100,
    contact: 25,
  })) {
    const value = typeof input?.[key] === "string" ? input[key].trim() : "";
    if (!value || value.length > max || /[\x00-\x1f]/.test(value))
      return {
        error: "Enter a valid " + key + " (up to " + max + " characters).",
      };
    data[key] = value;
  }
  if (!/^[a-z0-9][a-z0-9._/-]*$/i.test(data.registration))
    return {
      error:
        "Use letters, numbers, dots, underscores, slashes or hyphens for registration.",
    };
  if (!/\p{L}/u.test(data.name)) return { error: "Enter a valid full name." };
  if (!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(data.email))
    return { error: "Enter a valid email address." };
  if (
    !/^\+?[\d ()-]+$/.test(data.contact) ||
    !/^\d{7,15}$/.test(data.contact.replace(/\D/g, ""))
  )
    return { error: "Enter a contact number with 7 to 15 digits." };
  if (
    !["number", "string"].includes(typeof input.semester) ||
    !/^([1-9]|1[0-2])$/.test(input.semester)
  )
    return { error: "Select semester 1 to 12." };
  data.semester = Number(input.semester);
  return { data };
}
if (typeof module !== "undefined") module.exports = validate;
